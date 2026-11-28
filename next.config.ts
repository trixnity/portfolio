import type { NextConfig } from 'next'

const config: NextConfig = {
  // The CV route reads these fonts from disk at runtime, so they must ship with its serverless function.
  outputFileTracingIncludes: {
    '/api/cv': ['./assets/Carlito-*.ttf'],
  },
}

export default config
