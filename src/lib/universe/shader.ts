// Ported from https://github.com/vlwkaos/threejs-blackhole
// Schwarzschild geodesic ray tracer with textured accretion disk, Doppler shift,
// relativistic beaming, seam-free mipmapped Milky Way lensing, and anti-aliased
// blackbody procedural stars.

export const VERTEX_SHADER = `
void main() {
    gl_Position = vec4(position, 1.0);
}
`

export const buildFragmentShader = (stepScale: number, maxSteps: number): string => `
#define STEP_SCALE ${stepScale.toFixed(3)}
#define NSTEPS ${maxSteps}
#define R_START 24.0
#define PI 3.141592653589793238462643383279
#define DEG_TO_RAD (PI / 180.0)
#define ROT_Z(a) mat3(cos(a), -sin(a), 0.0, sin(a), cos(a), 0.0, 0.0, 0.0, 1.0)

uniform float time;
uniform vec2 resolution;

uniform vec3 cam_pos;
uniform vec3 cam_right;
uniform vec3 cam_up;
uniform vec3 cam_dir;
uniform float tan_half_fov;
uniform vec2 cam_shift;
uniform vec3 cam_vel;

const float MIN_TEMPERATURE = 1800.0;
const float TEMPERATURE_RANGE = 28000.0;

uniform bool accretion_disk;
uniform bool use_disk_texture;
const float DISK_IN = 2.0;
const float DISK_WIDTH = 4.0;

uniform bool doppler_shift;
uniform bool lorentz_transform;
uniform bool beaming;

uniform float u_disk;
uniform float u_stars;
uniform float u_exposure;
uniform float u_reveal;
uniform vec2 u_pointer;
uniform float u_pointerPull;

uniform sampler2D bg_texture;
uniform sampler2D disk_texture;

float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
}

float hash13(vec3 p3) {
    p3 = fract(p3 * 0.1031);
    p3 += dot(p3, p3.zyx + 31.32);
    return fract((p3.x + p3.y) * p3.z);
}

vec3 hash33(vec3 p3) {
    p3 = fract(p3 * vec3(0.1031, 0.1030, 0.0973));
    p3 += dot(p3, p3.yxz + 33.33);
    return fract((p3.xxy + p3.yxx) * p3.zyx);
}

vec2 to_spherical(vec3 cartesian_coord) {
    vec2 uv = vec2(atan(cartesian_coord.z, cartesian_coord.x), asin(clamp(cartesian_coord.y, -1.0, 1.0)));
    uv *= vec2(1.0 / (2.0 * PI), 1.0 / PI);
    uv += 0.5;
    return uv;
}

vec3 lorentz_transform_velocity(vec3 u, vec3 v) {
    float speed = length(v);
    if (speed > 0.0) {
        float gamma = 1.0 / sqrt(1.0 - dot(v, v));
        float denominator = 1.0 - dot(v, u);
        return (u / gamma - v + (gamma / (gamma + 1.0)) * dot(u, v) * v) / denominator;
    }
    return u;
}

vec3 temp_to_color(float temp_kelvin) {
    vec3 color = vec3(0.0);
    temp_kelvin = clamp(temp_kelvin, 1000.0, 40000.0) / 100.0;

    if (temp_kelvin <= 66.0) {
        color.r = 255.0;
        color.g = clamp(99.4708025861 * log(temp_kelvin) - 161.1195681661, 0.0, 255.0);
    } else {
        float r_temp = max(temp_kelvin - 60.0, 0.001);
        color.r = clamp(329.698727446 * pow(r_temp, -0.1332047592), 0.0, 255.0);
        color.g = clamp(288.1221695283 * pow(r_temp, -0.0755148492), 0.0, 255.0);
    }

    if (temp_kelvin >= 66.0) {
        color.b = 255.0;
    } else if (temp_kelvin <= 19.0) {
        color.b = 0.0;
    } else {
        color.b = clamp(138.5177312231 * log(temp_kelvin - 10.0) - 305.0447927307, 0.0, 255.0);
    }

    return color / 255.0;
}

// Weak-field Schwarzschild deflection outside the strong-field bounding sphere
float deflectionF(float s, float b) {
    float q = b * b + s * s;
    return s * (2.0 * s * s + 3.0 * b * b) / (2.0 * b * q * sqrt(q));
}

vec3 bendSegment(vec3 o, vec3 d, float len) {
    vec3 c = o - dot(o, d) * d;
    float b = max(length(c), 1e-3);
    float s1 = dot(o, d);
    float da = deflectionF(s1 + len, b) - deflectionF(s1, b);
    return normalize(d - (c / b) * da);
}

vec3 bendToInfinity(vec3 o, vec3 d) {
    vec3 c = o - dot(o, d) * d;
    float b = max(length(c), 1e-3);
    float da = 1.0 / b - deflectionF(dot(o, d), b);
    return normalize(d - (c / b) * da);
}

vec2 seamSafeGrad(vec2 g) {
    g.x = fract(g.x + 0.5) - 0.5;
    return clamp(g, vec2(-0.12), vec2(0.12));
}

// Anti-aliased Milky Way sampling: mipmapped & anisotropic in bent regions,
// softly filtered when magnified to eliminate dark-sky JPEG macroblocking.
vec3 sampleMilkyWay(vec2 uv, vec2 dx, vec2 dy) {
    vec3 center = textureGrad(bg_texture, uv, dx, dy).rgb;
    float gradMag = max(length(dx), length(dy));

    if (gradMag < 0.0022) {
        vec2 texel = vec2(1.0 / 4096.0, 1.0 / 2048.0) * 1.65;
        vec3 s1 = textureGrad(bg_texture, uv + vec2( texel.x,  texel.y), dx, dy).rgb;
        vec3 s2 = textureGrad(bg_texture, uv + vec2(-texel.x,  texel.y), dx, dy).rgb;
        vec3 s3 = textureGrad(bg_texture, uv + vec2( texel.x, -texel.y), dx, dy).rgb;
        vec3 s4 = textureGrad(bg_texture, uv + vec2(-texel.x, -texel.y), dx, dy).rgb;
        vec3 smoothCol = (center * 2.0 + s1 + s2 + s3 + s4) / 6.0;
        center = mix(smoothCol, center, smoothstep(0.0006, 0.0022, gradMag));
    }

    return center;
}

// Anti-aliased procedural blackbody stars: crisp circular points everywhere,
// smoothly stretched into clean arcs in strongly lensed regions with zero pixelation.
vec3 starLayer(vec3 d, float scale, float density, float baseSize, float intensity, float footprint, float rayDoppler, float seed) {
    vec3 p = d * scale;
    vec3 id = floor(p);

    if (hash13(id + seed) >= density) {
        return vec3(0.0);
    }

    vec3 sp = normalize(id + 0.2 + 0.6 * hash33(id + seed * 3.17)) * scale;

    if (!all(equal(floor(sp), id))) {
        return vec3(0.0);
    }

    float dist = length(p - sp);
    float sigma = max(baseSize, footprint * scale * 0.65);
    float energy = (baseSize * baseSize) / (sigma * sigma);
    float lum = pow(hash13(id + seed * 7.31), 3.2);
    float starTemp = MIN_TEMPERATURE + TEMPERATURE_RANGE * pow(hash13(id + seed * 11.13), 2.4);

    if (doppler_shift) {
        float starVel = (hash13(id + seed * 17.9) - 0.5) * 0.35;
        float starDoppler = sqrt((1.0 + starVel) / (1.0 - starVel));
        starTemp /= rayDoppler * starDoppler;
    }

    vec3 tint = temp_to_color(starTemp);
    return tint * (0.2 + 1.45 * lum) * intensity * energy * exp(-dist * dist / (sigma * sigma));
}

vec3 starField(vec3 d, float footprint, float rayDoppler) {
    vec3 col = vec3(0.0);
    col += starLayer(d, 68.0, 0.085, 0.055, 0.95, footprint, rayDoppler, 1.37);
    col += starLayer(d, 155.0, 0.065, 0.065, 0.42, footprint, rayDoppler, 5.19);
    col += starLayer(d, 310.0, 0.045, 0.075, 0.22, footprint, rayDoppler, 9.73);
    return col;
}

void main() {
    vec2 uv = (2.0 * gl_FragCoord.xy - resolution) / resolution.y;

    // Subtle cursor lensing
    vec2 dm = uv - u_pointer;
    float pr2 = dot(dm, dm);
    uv += dm * (u_pointerPull * 0.0016 / (pr2 + 0.0036)) * exp(-pr2 * 9.0);

    uv -= cam_shift;

    vec3 ray_dir = normalize(cam_dir + (uv.x * cam_right + uv.y * cam_up) * tan_half_fov);

    if (lorentz_transform) {
        ray_dir = lorentz_transform_velocity(ray_dir, cam_vel);
    }

    vec4 color = vec4(0.0, 0.0, 0.0, 1.0);

    vec3 point = cam_pos;
    vec3 velocity = ray_dir;

    float ray_gamma = 1.0 / sqrt(max(1.0 - dot(cam_vel, cam_vel), 1e-4));
    float ray_doppler_factor = ray_gamma * (1.0 + dot(ray_dir, -cam_vel));

    float ray_intensity = 1.0;
    if (beaming) {
        ray_intensity /= pow(ray_doppler_factor, 3.0);
    }

    float r0 = length(point);
    bool tracing = true;
    bool hit_horizon = false;
    vec3 out_dir = ray_dir;

    if (r0 > R_START) {
        float pd = dot(point, ray_dir);
        float disc = pd * pd - (r0 * r0 - R_START * R_START);

        if (pd >= 0.0 || disc <= 0.0) {
            tracing = false;
            out_dir = bendToInfinity(point, ray_dir);
        } else {
            float t = -pd - sqrt(disc);
            velocity = bendSegment(point, ray_dir, t);
            point += ray_dir * t;
        }
    }

    vec3 c = cross(point, velocity);
    float h2 = dot(c, c);

    vec3 oldpoint = point;
    float r2 = dot(point, point);
    float dist = sqrt(r2);
    bool escaped_box = false;

    if (tracing) {
        for (int i = 0; i < NSTEPS; i++) {
            float step_size = dist < 3.0
                ? mix(0.018, 0.04, clamp((dist - 1.0) * 0.5, 0.0, 1.0))
                : clamp(0.04 + (dist - 3.0) * 0.06, 0.04, 0.85);
            step_size *= STEP_SCALE;

            oldpoint = point;

            // 2nd-order velocity-Verlet symplectic step
            vec3 accel0 = -1.5 * h2 * point / (r2 * r2 * dist);
            velocity += accel0 * (0.5 * step_size);
            point += velocity * step_size;

            float rn2 = dot(point, point);
            float rn = sqrt(rn2);

            if (rn <= 1.0) {
                hit_horizon = true;
                out_dir = normalize(velocity);
                break;
            }

            vec3 accel1 = -1.5 * h2 * point / (rn2 * rn2 * rn);
            velocity += accel1 * (0.5 * step_size);
            r2 = rn2;
            dist = rn;

            // Accretion disk intersection on equatorial plane
            if (accretion_disk && oldpoint.y * point.y < 0.0) {
                float lambda = -oldpoint.y / (point.y - oldpoint.y);
                vec3 intersection = mix(oldpoint, point, lambda);
                float r = length(intersection);

                if (DISK_IN <= r && r <= DISK_IN + DISK_WIDTH) {
                    float phi = atan(intersection.x, intersection.z);
                    vec3 disk_velocity = vec3(-intersection.x, 0.0, intersection.z) / sqrt(2.0 * (r - 1.0)) / (r * r);
                    phi -= time;
                    phi = mod(phi, PI * 2.0);

                    float disk_gamma = 1.0 / sqrt(max(1.0 - dot(disk_velocity, disk_velocity), 1e-4));
                    float disk_doppler_factor = disk_gamma * (1.0 + dot(ray_dir / max(dist, 1e-4), disk_velocity));

                    float inner_edge = smoothstep(DISK_IN, DISK_IN + 0.14, r);
                    float reveal_edge = DISK_IN + (DISK_WIDTH + 0.85) * u_reveal;
                    float reveal_mask = smoothstep(reveal_edge, reveal_edge - 0.8, r) * u_reveal * inner_edge;

                    if (use_disk_texture) {
                        vec2 tex_coord = vec2(mod(phi, 2.0 * PI) / (2.0 * PI), 1.0 - (r - DISK_IN) / DISK_WIDTH);
                        vec4 disk_color = texture2D(disk_texture, tex_coord) / (ray_doppler_factor * disk_doppler_factor);
                        float disk_alpha = clamp(dot(disk_color, disk_color) / 4.5, 0.0, 1.0);

                        if (beaming) {
                            disk_alpha /= pow(disk_doppler_factor, 3.0);
                        }

                        color.rgb += disk_color.rgb * disk_alpha * u_disk * reveal_mask;
                    } else {
                        float disk_temperature = 10000.0 * pow(r / DISK_IN, -0.75);

                        if (doppler_shift) {
                            disk_temperature /= ray_doppler_factor * disk_doppler_factor;
                        }

                        vec3 disk_color = temp_to_color(disk_temperature);
                        float disk_alpha = clamp(dot(disk_color, disk_color) / 3.0, 0.0, 1.0);

                        if (beaming) {
                            disk_alpha /= pow(disk_doppler_factor, 3.0);
                        }

                        color.rgb += disk_color * disk_alpha * u_disk * reveal_mask;
                    }
                }
            }

            if (dist > R_START + 1.0 && dot(point, velocity) > 0.0) {
                out_dir = bendToInfinity(point, normalize(velocity));
                escaped_box = true;
                break;
            }
        }

        if (!hit_horizon && !escaped_box) {
            out_dir = normalize(velocity);
        }
    }

    // Compute sky derivatives in uniform control flow for seam-free mipmapped lensing.
    // Aim into darker deep space off the bright galactic core so the background stays quiet and dark.
    vec3 sky_rot = normalize(out_dir) * ROT_Z(-28.0 * DEG_TO_RAD);
    float sy = 0.6428; // sin(40 deg)
    float cy = 0.7660; // cos(40 deg)
    float sp = 0.3420; // sin(20 deg)
    float cp = 0.9397; // cos(20 deg)
    vec3 sky_yaw = vec3(sky_rot.x * cy - sky_rot.z * sy, sky_rot.y, sky_rot.x * sy + sky_rot.z * cy);
    vec3 sky_dir = vec3(sky_yaw.x, sky_yaw.y * cp - sky_yaw.z * sp, sky_yaw.y * sp + sky_yaw.z * cp);
    vec2 sky_uv = to_spherical(sky_dir);
    vec2 sky_dx = seamSafeGrad(dFdx(sky_uv));
    vec2 sky_dy = seamSafeGrad(dFdy(sky_uv));
    float sky_footprint = clamp(length(fwidth(sky_dir)), 1e-5, 0.08);

    if (!hit_horizon) {
        vec3 sky = starField(sky_dir, sky_footprint, ray_doppler_factor);
        vec3 mw = sampleMilkyWay(sky_uv, sky_dx, sky_dy);
        float mw_luma = dot(mw, vec3(0.299, 0.587, 0.114));
        sky += mix(vec3(mw_luma), mw, 0.6) * 0.22;
        color.rgb += sky * u_stars * mix(0.2, 1.0, u_reveal);
    }

    vec3 final_color = clamp(color.rgb * ray_intensity * u_exposure, 0.0, 1.0);
    final_color += (hash12(gl_FragCoord.xy + fract(time * 0.37) * 61.0) - 0.5) / 255.0;

    gl_FragColor = vec4(max(final_color, vec3(0.0)), 1.0);
}
`
