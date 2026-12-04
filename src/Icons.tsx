const paths = {
  compass: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m16 8-2.4 5.6L8 16l2.4-5.6Z" />
    </>
  ),
  panel: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M9 4v16m0-10h12" />
    </>
  ),
  plus: <path d="M12 5v14M5 12h14" />,
  arrow: <path d="M5 12h14m-6-6 6 6-6 6" />,
  back: <path d="M19 12H5m6 6-6-6 6-6" />,
  heart: (
    <path d="M20.4 4.8a5.2 5.2 0 0 0-7.4 0L12 6l-1.1-1.2a5.2 5.2 0 0 0-7.4 7.4L12 21l8.4-8.8a5.2 5.2 0 0 0 0-7.4Z" />
  ),
  pin: (
    <>
      <path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z" />
      <circle cx="12" cy="10" r="2" />
    </>
  ),
  search: (
    <>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="m16 16 5 5" />
    </>
  ),
  sparkle: (
    <>
      <path d="m12 2 2.7 7.3L22 12l-7.3 2.7L12 22l-2.7-7.3L2 12l7.3-2.7Z" />
    </>
  ),
  file: (
    <>
      <path d="M6 3h8l4 4v14H6ZM13 3v6h5M9 13h6m-6 4h5" />
    </>
  ),
  close: <path d="m6 6 12 12M18 6 6 18" />,
  check: <path d="m4 12 5 5L20 6" />,
}
export function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[name]}
    </svg>
  )
}
export function Brand() {
  return (
    <a href="#explorar" className="brand" aria-label="Furrify, explorar talleres">
      <span className="brandmark">
        <svg viewBox="0 0 40 40" aria-hidden="true" fill="currentColor">
          <ellipse cx="8" cy="18" rx="4" ry="5.4" transform="rotate(-25 8 18)" />
          <ellipse cx="16" cy="10" rx="4" ry="5.5" transform="rotate(-12 16 10)" />
          <ellipse cx="26" cy="11" rx="4" ry="5.6" transform="rotate(18 26 11)" />
          <ellipse cx="32" cy="19" rx="3.7" ry="5" transform="rotate(27 32 19)" />
          <path d="M9 28c1-4 5-6 7-10 2-4 6-4 9 0 2 4 6 7 6 11 0 4-3 6-7 4-3-1-5-1-8 0-5 2-9 0-7-5Z" />
        </svg>
      </span>
      furrify
    </a>
  )
}
