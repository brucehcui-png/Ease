import { useEffect, useRef, useState } from 'react'
import { DOOR_LEFT, DOOR_RIGHT, LETTER_ROWS } from './launchLogo'
import './LaunchSplash.css'

// Opening animation: the logo's two doors stay still while the letters between them
// slide sideways, row by row, AS -> HO -> AS. About 2 s, then the splash fades away.
const SEQUENCE = ['AS', 'HO', 'AS']
const T = { start: 240, slide: 300, stagger: 60, hold: 460, total: 2000, fade: 260 }
const CHANGE = T.slide + 2 * T.stagger
const ROWS: [number, number][] = [[6, 162], [178, 334], [350, 506]]   // top, middle, bottom (artwork units)
const WIN_X = 158, WIN_W = 196                                         // the space between the doors

const rowPath = (pair: string, row: number) =>
  (LETTER_ROWS[pair[0] + '0']?.[row] ?? '') + (LETTER_ROWS[pair[1] + '1']?.[row] ?? '')

// ease-in-out, a touch of snap at the end
const ease = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2)
const clamp01 = (v: number) => Math.min(1, Math.max(0, v))

export default function LaunchSplash({ onDone }: { onDone: () => void }) {
  const [leaving, setLeaving] = useState(false)
  const outRefs = useRef<(SVGPathElement | null)[]>([])
  const inRefs = useRef<(SVGPathElement | null)[]>([])
  const outBox = useRef<(SVGSVGElement | null)[]>([])
  const inBox = useRef<(SVGSVGElement | null)[]>([])

  useEffect(() => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    const changes = SEQUENCE.length - 1
    const shown = ROWS.map(() => ['', ''])

    const frame = (t: number) => {
      ROWS.forEach((_, r) => {
        // which change this row is in (or has last finished)
        let k = 0
        while (k < changes - 1 && t >= T.start + (k + 1) * (CHANGE + T.hold)) k++
        const t0 = T.start + k * (CHANGE + T.hold) + r * T.stagger
        const p = ease(clamp01((t - t0) / T.slide))
        const from = SEQUENCE[k], to = SEQUENCE[k + 1]
        // rows alternate direction; the way back runs the other way, like doors sliding shut
        const dir = (r % 2 ? 1 : -1) * (k % 2 ? -1 : 1)
        const dOut = rowPath(from, r), dIn = rowPath(to, r)
        if (shown[r][0] !== dOut) { outRefs.current[r]?.setAttribute('d', dOut); shown[r][0] = dOut }
        if (shown[r][1] !== dIn) { inRefs.current[r]?.setAttribute('d', dIn); shown[r][1] = dIn }
        const o = outBox.current[r], i = inBox.current[r]
        if (o) o.style.transform = `translateX(${dir * p * 100}%)`
        if (i) i.style.transform = `translateX(${dir * (p - 1) * 100}%)`
      })
    }

    let raf = 0
    const begin = performance.now()
    const end = reduced ? 700 : T.total
    frame(0)
    const loop = (now: number) => {
      const t = now - begin
      if (!reduced) frame(t)
      if (t < end) raf = requestAnimationFrame(loop)
      else setLeaving(true)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [])

  return (
    <div className={'launch-splash' + (leaving ? ' is-leaving' : '')} aria-hidden="true"
      onTransitionEnd={e => { if (leaving && e.target === e.currentTarget) onDone() }}>
      <div className="launch-splash__logo">
        <svg className="launch-splash__doors" viewBox="0 0 512 512">
          <path d={DOOR_LEFT} /><path d={DOOR_RIGHT} />
        </svg>
        {ROWS.map(([y0, y1], r) => (
          <div key={r} className="launch-splash__row" style={{
            left: `${(WIN_X / 512) * 100}%`, width: `${(WIN_W / 512) * 100}%`,
            top: `${(y0 / 512) * 100}%`, height: `${((y1 - y0) / 512) * 100}%`,
          }}>
            {[outBox, inBox].map((box, j) => (
              <svg key={j} ref={el => { box.current[r] = el }} viewBox={`${WIN_X} ${y0} ${WIN_W} ${y1 - y0}`}>
                {/* The first letters are drawn straight away, so the first frame isn't empty doors.
                    The incoming row starts blank; the animation fills it in. */}
                <path ref={el => { (j ? inRefs : outRefs).current[r] = el }}
                  d={j ? undefined : rowPath(SEQUENCE[0], r)} />
              </svg>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}
