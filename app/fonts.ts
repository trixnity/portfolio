import { Instrument_Sans, JetBrains_Mono } from 'next/font/google'

// Shared by the public site and the admin, so both read as one product.
export const sans = Instrument_Sans({ subsets: ['latin'], weight: ['400', '500', '600'], variable: '--font-sans', display: 'swap' })
// Tech stacks, dates and other meta.
export const mono = JetBrains_Mono({ subsets: ['latin'], weight: ['400', '500'], variable: '--font-mono', display: 'swap' })
