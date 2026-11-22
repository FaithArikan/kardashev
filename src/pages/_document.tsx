import type { FC, ReactNode } from 'react'

import {
Html,
Head,
Main,
NextScript
} from 'next/document'

const Document: FC = (): ReactNode => {
return (
<Html lang='en'>
<Head>
<link rel='icon' href='/favicon.svg' type='image/svg+xml' />
<noscript dangerouslySetInnerHTML={{ __html: '<style>[data-gravity="pending"]{opacity:1 !important}#umbra-intro{display:none}</style>' }} />
</Head>

<body className='min-h-full flex flex-col bg-void'>
<Main />
<NextScript />
</body>
</Html>
)
}

export default Document
