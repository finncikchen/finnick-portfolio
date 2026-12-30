import { Hexagon, LayoutDashboard, WandSparkles, X } from 'lucide-react'
import { Stage } from '../../vendor/stageshow/stage'
import AgentLight from './AgentLight'
import AgentOrb from './AgentOrb'
import './AgentCover.css'

// The home cover for Cisco: the AI Insights card from the prototype, large, on a dark ground. The assistant's mark
// says hello, moves into the card and works while it loads, the insight writes itself, its action runs and lands.
// The card, its states, its copy and the mark are the prototype's; only the ground, the light and the camera are added.

function Words({ text, from = 0 }) {
  return text.split(' ').map((word, i) => <span key={i} className="ac-word" style={{ '--i': i + from }}>{word} </span>)
}

function Bar({ x, y, w }) {
  return <i className="ac-bar" style={{ left: x, top: y, width: w }}><b /></i>
}

const RESTING = { live: false, hand: false, face: 'rest', orb: 'off' }
const REST = { x: 640, y: 380 }

async function script(a) {
  await a.set({ live: true, face: 'hello', orb: 'hello' })
  await a.wait(2150)
  a.mark('load')
  await a.set({ face: 'load', orb: 'work' })
  await a.wait(2300)
  await a.set({ orb: 'end' })
  await a.wait(420)
  a.mark('ready')
  await a.set({ face: 'ready' })
  await a.wait(1700)
  await a.set({ hand: true })
  await a.enter({ at: 'led', x: 0.5, y: 0.6 })
  await a.wait(200)
  await a.click({ at: 'led', x: 0.5, y: 0.6 })
  // The press finishes on the button before the card answers
  await a.wait(240)
  a.mark('run')
  await a.set({ face: 'run', orb: 'work', hand: false })
  a.move(REST, { duration: 200 })
  await a.wait(1900)
  await a.set({ orb: 'end' })
  await a.wait(480)
  a.mark('done')
  await a.set({ face: 'done' })
  await a.wait(1700)
  a.mark('end')
  await a.set(RESTING)
  await a.wait(1800)
}

export default function AgentCover() {
  return (
    <Stage
      width={720}
      height={405}
      fill
      unframed
      initial={RESTING}
      play="loop"
      inViewAt={0.6}
      poster={{ ...RESTING, live: true, face: 'ready' }}
      script={script}
      cursor={{ at: REST, style: 'large', ripple: true }}
      tokens={{ '--ss-font': 'Inter, system-ui, sans-serif' }}
      className="ac"
    >
      {s => {
        const on = face => s.face === face || undefined
        return (
          <div className="ac-scene" data-face={s.face} data-live={s.live || undefined} data-hand={s.hand || undefined}>
            <div className="ac-cam">
              <AgentLight face={s.face} />
              <i className="ac-logo" />
              <div className="ac-name" data-on={on('hello')}><Words text="AI Insights" /></div>
              <div className="ac-card">
                <i className="ac-field" />
                <div className="ac-face ac-load" data-on={on('load')}>
                  <Bar x={52} y={21} w={214} /><Bar x={24} y={50} w={408} /><Bar x={24} y={70} w={296} />
                </div>
                <div className="ac-face" data-on={on('ready')}>
                  <span className="ac-alert"><Hexagon size={17} strokeWidth={2.5} fill="currentColor" /><X size={9} strokeWidth={4} /></span>
                  <div className="ac-title"><Words text="Power Supply 1 lost input" /></div>
                  <div className="ac-desc"><Words text="Power Supply 1 has lost input or the input is out of range. Check the power source or replace the power supply." from={4} /></div>
                  <div className="ac-btns">
                    <span className="ac-btn" data-target="led" data-cursor="hand"><WandSparkles size={14} strokeWidth={2.25} />Turn on Locator LED</span>
                    <span className="ac-btn ac-btn--quiet"><LayoutDashboard size={14} strokeWidth={1} fill="currentColor" />Open in Canvas</span>
                  </div>
                </div>
                <div className="ac-face" data-on={on('run')}>
                  <div className="ac-title">Turning on Locator LED</div>
                  <div className="ac-desc">Sending the command to the server…</div>
                </div>
                <div className="ac-face ac-done" data-on={on('done')}>
                  <span className="ac-check"><svg viewBox="0 0 20 20" width="22" height="22" aria-hidden><path d="M5 10.5l3.4 3.4L15 7" pathLength="1" /></svg></span>
                  Locator LED is on
                </div>
              </div>
              <AgentOrb phase={s.orb} />
            </div>
          </div>
        )
      }}
    </Stage>
  )
}
