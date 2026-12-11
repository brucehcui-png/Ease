import type { ButtonHTMLAttributes, ReactNode } from 'react'
import './IconButton.css'

/*
 * Round header icons from Figma ("Group 353" / "search"), drawn with CSS
 * variables instead of baked-in colours so every icon shares two states:
 *   idle   → mint circle, blue icon
 *   active → blue circle, mint icon   (pressed, or `active` e.g. filter open)
 * Path data is copied unchanged from the Figma SVG exports (34 × 34 frame).
 */
const ICONS = {
  location: (
    <>
      <path d="M20 13C20 14.6569 18.6569 16 17 16C15.3431 16 14 14.6569 14 13C14 11.3431 15.3431 10 17 10C18.6569 10 20 11.3431 20 13Z" strokeMiterlimit="10" />
      <path d="M24 13.2352C24 13.843 23.9333 14.3025 23.8929 14.5093C22.9958 18.8955 19.0538 24.9944 16.999 28C14.9441 24.9944 11.0102 18.8976 10.1091 14.5113C10.0667 14.3046 10 13.8451 10 13.2352C10 9.23953 13.1338 6 16.999 6C20.8642 6 24 9.23953 24 13.2352Z" strokeMiterlimit="10" strokeLinejoin="round" />
    </>
  ),
  filter: (
    <path d="M17 11V9M17 11C15.8954 11 15 11.8954 15 13C15 14.1046 15.8954 15 17 15M17 11C18.1046 11 19 11.8954 19 13C19 14.1046 18.1046 15 17 15M11 23C12.1046 23 13 22.1046 13 21C13 19.8954 12.1046 19 11 19M11 23C9.89543 23 9 22.1046 9 21C9 19.8954 9.89543 19 11 19M11 23V25M11 19V9M17 15V25M23 23C24.1046 23 25 22.1046 25 21C25 19.8954 24.1046 19 23 19M23 23C21.8954 23 21 22.1046 21 21C21 19.8954 21.8954 19 23 19M23 23V25M23 19V9" strokeLinecap="round" strokeLinejoin="round" />
  ),
  search: (
    // 24 × 24 Figma icon, placed at (6, 5) inside the 34px bubble as in the design.
    <path transform="translate(6 5)" d="M21 21L15 15M17 10C17 13.866 13.866 17 10 17C6.13401 17 3 13.866 3 10C3 6.13401 6.13401 3 10 3C13.866 3 17 6.13401 17 10Z" strokeLinecap="round" strokeLinejoin="round" />
  ),
  // Figma "camera" (24 × 24), placed at (5, 5) in its bubble as in the Details frame.
  camera: (
    <path transform="translate(5 5)" d="M13.9296 4H10.0704C9.40166 4 8.7772 4.3342 8.40627 4.8906L7.59373 6.1094C7.2228 6.6658 6.59834 7 5.92963 7H5C3.89543 7 3 7.89543 3 9V18C3 19.1046 3.89543 20 5 20H19C20.1046 20 21 19.1046 21 18V9C21 7.89543 20.1046 7 19 7H18.0704C17.4017 7 16.7772 6.6658 16.4063 6.1094L15.5937 4.8906C15.2228 4.3342 14.5983 4 13.9296 4ZM15 13C15 14.6569 13.6569 16 12 16C10.3431 16 9 14.6569 9 13C9 11.3431 10.3431 10 12 10C13.6569 10 15 11.3431 15 13Z" strokeLinecap="round" strokeLinejoin="round" />
  ),
  // Figma "Group 160" / "x".
  close: <path d="M11 23L23 11M11 11L23 23" strokeLinecap="round" strokeLinejoin="round" />,
  // Not in Figma: switch front/back camera, drawn to match the set.
  flip: <path d="M10 15a7 7 0 0 1 12.4-3.6L24 13M24 19a7 7 0 0 1-12.4 3.6L10 21M24 8v5h-5M10 26v-5h5" strokeLinecap="round" strokeLinejoin="round" />,
  // Not in Figma: drawn to match the set (2px stroke, round caps).
  back: <path d="M19.5 10L12.5 17L19.5 24" strokeLinecap="round" strokeLinejoin="round" />,
  // Not in Figma: sun behind a cloud, for jumping back to today's weather. The cloud is
  // filled with the bubble colour so it hides the sun behind it.
  weather: (
    <>
      <circle cx="13.5" cy="13" r="3.5" />
      <path d="M13.5 6.5V7.5M7 13H8M8.9 8.4L9.6 9.1M18.1 8.4L17.4 9.1" strokeLinecap="round" />
      <path d="M14 25H24A3.5 3.5 0 0 0 24.4 18A5 5 0 0 0 15 17.3A3.9 3.9 0 0 0 14 25Z"
        fill="var(--icon-bg)" strokeLinejoin="round" />
    </>
  ),
  // Not in Figma: a coat hanger, for jumping to the whole wardrobe.
  wardrobe: (
    <path d="M15 11C15 9.9 15.9 9 17 9C18.1 9 19 9.9 19 11C19 12.1 18.1 13 17 13V14.5M17 14.5L8.6 20.6C7.9 21.1 8.2 22.2 9.1 22.2H24.9C25.8 22.2 26.1 21.1 25.4 20.6L17 14.5Z"
      strokeLinecap="round" strokeLinejoin="round" />
  ),
} satisfies Record<string, ReactNode>

export type IconName = keyof typeof ICONS

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon: IconName
  /** Accessible name; the icon itself is decorative. */
  label: string
  /** Shows the active (blue) state, e.g. while the panel this button opens is showing. */
  active?: boolean
  /** Set for on/off buttons (like the filter) so screen readers announce the state. */
  toggle?: boolean
  /** Blue circle, light icon — the close (✕) button in Figma is drawn this way. */
  inverted?: boolean
}

export default function IconButton({ icon, label, active = false, toggle = false, inverted = false, className, ...rest }: Props) {
  return (
    <button
      type="button"
      className={['icon-button', active && 'is-active', inverted && 'icon-button--inverted', className].filter(Boolean).join(' ')}
      aria-label={label}
      aria-pressed={toggle ? active : undefined}
      {...rest}
    >
      <svg width="34" height="34" viewBox="0 0 34 34" fill="none" aria-hidden="true">
        <circle className="icon-button__bg" cx="17" cy="17" r="17" />
        <g className="icon-button__glyph" strokeWidth="2">{ICONS[icon]}</g>
      </svg>
    </button>
  )
}
