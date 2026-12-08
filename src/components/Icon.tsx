import type { ReactNode } from 'react'

const paths = {
  sprout: <path d="M12 21v-8m0 2C6 15 3 12 3 7c5 0 9 2 9 8Zm0-2c0-6 4-9 9-9 0 5-3 9-9 9Z" />,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" /></>,
  cloud: <path d="M7 18a4 4 0 1 1 .7-7.9A5.5 5.5 0 0 1 18 12a3 3 0 1 1 0 6Z" />,
  partlyCloudy: <><path d="M3 9h1m4-6v1M4.5 5.5l1 1m6-1 1-1M6 10a3 3 0 0 1 5-3" /><path d="M8 19a3.5 3.5 0 1 1 .7-6.9 5 5 0 0 1 9.4 1 3 3 0 1 1 .9 5.9Z" /></>,
  rain: <><path d="M7 15a4 4 0 1 1 .7-7.9A5.5 5.5 0 0 1 18 9a3 3 0 1 1 0 6Z" /><path d="m8 18-1 2m6-2-1 2m6-2-1 2" /></>,
  snow: <><path d="M7 13a3.5 3.5 0 1 1 .7-6.9A5.5 5.5 0 0 1 18 7a3 3 0 1 1 0 6Z" /><path d="M12 15v7m-3-5.25 6 3.5m-6 0 6-3.5" /></>,
  tasks: <><rect x="4" y="4" width="16" height="16" rx="4" /><path d="m8 12 3 3 5-6" /></>,
  diary: <><path d="M12 6c-3-2-6-2-9-1v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1Zm0 0v14" /></>,
  arrow: <path d="m9 6 6 6-6 6" />,
  back: <path d="M19 12H5m7-7-7 7 7 7" />,
  more: <path d="M5 12h.01M12 12h.01M19 12h.01" strokeWidth="3" />,
} satisfies Record<string, ReactNode>

export function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      {paths[name]}
    </svg>
  )
}
