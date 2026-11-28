import { Instrument_Sans, Newsreader } from 'next/font/google'

// Shared by the public site and the admin, so both read as one product.
export const sans = Instrument_Sans({ subsets: ['latin'], weight: ['400', '500', '600'], variable: '--font-sans', display: 'swap' })
export const serif = Newsreader({ subsets: ['latin'], weight: ['400', '500'], variable: '--font-serif', display: 'swap' })
