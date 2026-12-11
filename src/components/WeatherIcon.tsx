import type { WeatherKind } from '../weather/types'
import './WeatherIcon.css'

/*
 * Weather icons drawn to match the Figma cloud (homepage "Layer_1"):
 * white fill, #2E3192 outline, 3.45px stroke, round caps and joins.
 * Every icon shares the cloud's 118 × 77 box so the card layout never shifts.
 * Outlines use `vector-effect: non-scaling-stroke` (WeatherIcon.css), so the
 * stroke width is in screen pixels: shrinking a shape (the small cloud above
 * rain…) or the whole icon (hourly row) never makes the line hairline-thin.
 */

const W = 118
const H = 77
const STROKE = '#2E3192'

/** The Figma cloud, unchanged. */
const CLOUD = 'M116.277 56.666C116.277 67.0242 106.849 75.4245 95.2165 75.4245H22.7893C11.1563 75.4245 1.72254 67.0242 1.72254 56.666C1.72254 47.6858 8.8022 40.1813 18.2647 38.3381C18.2532 38.1085 18.2475 37.8731 18.2475 37.6434C18.2475 27.1072 28.4392 18.5633 41.008 18.5633C42.5851 18.5633 44.122 18.6954 45.6187 18.9595C49.6495 8.89412 60.0651 1.7226 72.2779 1.7226C87.9933 1.7226 100.729 13.5852 100.729 28.2153C100.729 31.7293 99.9937 35.0825 98.6558 38.1544C108.652 39.6128 116.277 47.347 116.277 56.666Z'

/** Crescent: outer circle (59, 38.5) r26 minus a circle (73, 28) r20. */
const MOON = 'M60.32 12.53A26 26 0 1 0 84.3 44.5A20 20 0 0 1 60.32 12.53Z'

function Cloud({ x = 0, y = 0, scale = 1 }: { x?: number; y?: number; scale?: number }) {
  return <path d={CLOUD} fill="var(--color-bg)" transform={`translate(${x} ${y}) scale(${scale})`} />
}

/** The cloud at 71%, centred at the top, leaving room underneath for rain, snow… */
const SmallCloud = () => <Cloud x={17} y={0} scale={0.71} />

function Sun({ cx = 59, cy = 38.5, r = 15, rays = true }: { cx?: number; cy?: number; r?: number; rays?: boolean }) {
  return (
    <g>
      {rays && Array.from({ length: 8 }, (_, i) => {
        const a = (i * Math.PI) / 4
        const r1 = r + 8
        const r2 = r + 16
        return <line key={i} x1={cx + r1 * Math.cos(a)} y1={cy + r1 * Math.sin(a)} x2={cx + r2 * Math.cos(a)} y2={cy + r2 * Math.sin(a)} />
      })}
      <circle cx={cx} cy={cy} r={r} fill="var(--color-bg)" />
    </g>
  )
}

function Snowflake({ x, y, s = 5 }: { x: number; y: number; s?: number }) {
  const d = s * 0.866
  return (
    <g>
      <line x1={x} y1={y - s} x2={x} y2={y + s} />
      <line x1={x - d} y1={y - s / 2} x2={x + d} y2={y + s / 2} />
      <line x1={x - d} y1={y + s / 2} x2={x + d} y2={y - s / 2} />
    </g>
  )
}

function Drawing({ kind, night }: { kind: WeatherKind; night: boolean }) {
  switch (kind) {
    case 'clear':
      return night ? <path d={MOON} fill="var(--color-bg)" /> : <Sun />
    case 'partly':
      // Sun (or moon) peeking out from behind the top-right of the cloud.
      return (
        <>
          {night
            ? <path d={MOON} fill="var(--color-bg)" transform="translate(48 -4) scale(0.7)" />
            : <Sun cx={88} cy={24} r={12} />}
          <Cloud x={0} y={16} scale={0.8} />
        </>
      )
    case 'rain':
      return (
        <>
          <SmallCloud />
          {[38, 55, 72, 89].map((x, i) => <line key={x} x1={x} y1={62 + (i % 2) * 2} x2={x - 5} y2={73 + (i % 2) * 2} />)}
        </>
      )
    case 'drizzle':
      return (
        <>
          <SmallCloud />
          {[42, 59, 76].map(x => <line key={x} x1={x} y1={64} x2={x - 2.5} y2={70} />)}
        </>
      )
    case 'thunderstorm':
      return (
        <>
          <SmallCloud />
          <path d="M63 47L50 64H59L54 76L70 58H61L66 47Z" fill="var(--color-bg)" />
        </>
      )
    case 'snow':
      return (
        <>
          <SmallCloud />
          <Snowflake x={40} y={67} />
          <Snowflake x={59} y={70} />
          <Snowflake x={78} y={67} />
        </>
      )
    case 'fog':
      return (
        <>
          <SmallCloud />
          <line x1={30} y1={62} x2={88} y2={62} />
          <line x1={22} y1={68.5} x2={80} y2={68.5} />
          <line x1={38} y1={75} x2={96} y2={75} />
        </>
      )
    default:
      return <Cloud />
  }
}

/** A weather icon at any size; keeps the 118 × 77 proportions. */
export default function WeatherIcon({ kind, night = false, width = W, label }: {
  kind: WeatherKind
  night?: boolean
  width?: number
  /** Accessible description, e.g. "overcast clouds". Omit when the icon is decorative. */
  label?: string
}) {
  const height = (width * H) / W
  // 3.45px at full size, as in Figma; small icons keep a 1.6px minimum so they still read.
  const strokeWidth = Math.max(1.6, (3.445 * width) / W)
  return (
    <svg className="weather-icon" width={width} height={height} viewBox={`0 0 ${W} ${H}`} fill="none"
      stroke={STROKE} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round"
      role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <Drawing kind={kind} night={night} />
    </svg>
  )
}
