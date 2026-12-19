import {createRoot} from 'react-dom/client'
import {useEffect, useRef, useState} from 'react'
import {Calculator, Check, ChevronUp, Clock3, Minus, Moon, Plus, RotateCcw, Sun, Trophy, Undo2, X} from 'lucide-react'
import {limits, scoreBid, type Contract, addRound, isPair, MAX_POINTS, readPoints, TARGET, totals, winner, type Pair, type Team} from './scoring'
import '@fontsource/ibm-plex-sans-arabic/arabic-400.css'
import '@fontsource/ibm-plex-sans-arabic/arabic-600.css'
import '@fontsource/ibm-plex-sans-arabic/arabic-700.css'
import './style.css'

const teams = [0, 1] as const
const names = ['لنا', 'لهم']
const storageKey = 'balot-score-v1'
type Game = { rounds: Pair[], draft: Pair, dark: boolean }

function restore(): Game {
  try {
    const game = JSON.parse(localStorage.getItem(storageKey) || 'null')
    if (Array.isArray(game?.rounds) && game.rounds.every(isPair) && isPair(game.draft)) {
      return {rounds: game.rounds, draft: game.draft, dark: game.dark === true}
    }
  } catch { /* Browsers may block storage for local files. */ }
  return {rounds: [], draft: [0, 0], dark: false}
}

function Cards() {
  return <svg aria-hidden="true" viewBox="0 0 62 52" fill="var(--paper)" stroke="currentColor" strokeWidth="2.1">
    <rect x="5" y="8" width="26" height="39" rx="3.5" transform="rotate(-14 18 27)"/>
    <rect x="19" y="2" width="26" height="40" rx="3.5" stroke="var(--muted)"/>
    <g transform="rotate(15 40 27)">
      <rect x="24" y="8" width="31" height="40" rx="3.5"/>
      <path d="M39.5 34 33 27.6C28 22 35.8 17 39.5 22.4 43.2 17 51 22 46 27.6Z" fill="var(--red)" stroke="none"/>
    </g>
  </svg>
}

function Suit({team}: {team: Team}) {
  return <svg className="suit" aria-hidden="true" viewBox="0 0 24 24">
    {team === 0
      ? <path fill="currentColor" d="M12 0 2.6 9.4C-3.7 16 5.4 24 11 16.7 10.6 20 9.7 21.7 7 23.4H17C14.3 21.7 13.4 20 13 16.7 18.6 24 27.7 16 21.4 9.4Z"/>
      : <path fill="var(--red)" d="M12 23 2.1 12.6C-4 5.9 4.6-3.7 11.1 2.9L12 3.9 12.9 2.9C19.4-3.7 28 5.9 21.9 12.6Z"/>}
  </svg>
}

function Scoreboard({scores, won}: {scores: Pair, won: Team | null}) {
  return <section className="scores" aria-label="نتيجة الصكة" aria-live="polite">
    {teams.map(t => <div key={t} className={t === won ? 'champion' : undefined}>
      <h2><Suit team={t}/>{names[t]}</h2>
      <strong data-digits={String(Math.max(...scores)).length} className={Math.max(...scores) > 999 ? 'large-score' : ''} key={scores[t]}>{scores[t]}</strong>
      <div className="track"><span style={{width: Math.min(scores[t]/TARGET*100,100)+'%'}}/></div>
    </div>)}
    <div className="target" aria-label="الهدف 152 نقطة"><Trophy/>{TARGET}</div>
  </section>
}

function Result({scores, won, restart}: {scores: Pair, won: Team, restart: () => void}) {
  const result = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const popup = result.current
    popup?.showModal()
    return () => popup?.close()
  }, [])
  return <div className="winner">
    <h2 role="status"><Trophy/>الصكة {names[won]}</h2>
    <button className="primary" onClick={restart}><RotateCcw/>صكة جديدة</button>
    <dialog className="result" ref={result} aria-labelledby="result-title" aria-describedby="result-scores">
      <Trophy aria-hidden="true"/>
      <h2 id="result-title">{won === 0 ? 'فزنا بالصكة!' : 'فازوا بالصكة!'}</h2>
      <div className="final-totals" id="result-scores">
        {teams.map(t => <div key={t} className={t === won ? 'champion' : undefined}>
          <span><Suit team={t}/>{names[t]}</span>
          <strong>{scores[t]}</strong>
        </div>)}
      </div>
      <button className="primary" onClick={() => result.current?.close()}><Check/>تم</button>
    </dialog>
  </div>
}

function CardCalculator({apply}: {apply: (points: Pair) => void}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const field = useRef<HTMLInputElement>(null)
  const [amount, setAmount] = useState('')
  const [buyer, setBuyer] = useState<Team | null>(null)
  const [contract, setContract] = useState<Contract | null>(null)
  const raw = amount.trim() ? readPoints(amount) : null
  const max = limits[contract ?? 'hukm']
  const invalid = raw === null || raw > max
  const ready = !invalid && contract !== null

  return <>
    <button type="button" className="calculate" aria-haspopup="dialog" onClick={() => {
      setAmount('')
      setContract(null)
      setBuyer(null)
      dialog.current?.showModal()
      field.current?.focus()
    }}><Calculator/>حساب النقاط</button>
    <dialog ref={dialog} aria-labelledby="calc-title" className="calculator">
      <div className="calc-title">
        <h2 id="calc-title">حساب النقاط</h2>
        <button type="button" aria-label="إغلاق" onClick={() => dialog.current?.close()}><X/></button>
      </div>
      <label htmlFor="cards">مجموع الأبناط مع آخر أكلة</label>
      <input id="cards" ref={field} dir="ltr" inputMode="numeric" autoComplete="off"
        value={amount} onChange={e => setAmount(e.target.value)}
        onKeyDown={e => {if (e.key === 'Enter') {e.preventDefault(); e.currentTarget.blur()}}}/>
      {invalid && amount !== '' && <p role="alert">أدخل عددًا صحيحًا بين 0 و{max}</p>}
      <div className="choices" role="group" aria-label="نوع اللعب">
        {(['sun','hukm'] as const).map(mode =>
          <button key={mode} type="button" aria-pressed={contract === mode}
            onClick={() => setContract(mode)}>{mode === 'sun' ? 'صن' : 'حكم'}</button>)}
      </div>
      <h3>مين اشترى؟</h3>
      <div className="choices buyer" role="group" aria-label="مين اشترى؟">
        {teams.map(t => <button key={t} type="button" aria-pressed={buyer === t}
          onClick={() => setBuyer(t)}>{names[t]}</button>)}
        <button type="button" aria-pressed={buyer === null} onClick={() => setBuyer(null)}>تقسيم فقط</button>
      </div>
      <h3>الأبناط لمين؟</h3>
      <div className="choices" role="group" aria-label="الأبناط لمين؟">
        {teams.map(team => <button type="button" key={team} disabled={!ready} onClick={() => {
          if (!ready) return
          apply(scoreBid(raw, contract, team, buyer))
          dialog.current?.close()
        }}><Suit team={team}/>{names[team]}</button>)}
      </div>
      <small>اختيار صاحب الأبناط يعبّي الخانتين. حساب الشراء بدون مشاريع أو دبل.</small>
    </dialog>
  </>
}

function PointEntry({team, value, change, invalid}: {
  team: Team, value: number, change: (n: number) => void, invalid: () => void
}) {
  const label = names[team]
  return <div role="group" aria-label={label}>
    <div className="stepper">
      <button type="button" aria-label={'زيادة نقطة ' + label} onClick={() => change(Math.min(MAX_POINTS, value + 1))}><Plus/></button>
      <input dir="ltr" inputMode="numeric" autoComplete="off" aria-label={'نقاط ' + label}
        placeholder="0" value={value || ''} onFocus={event => event.target.select()}
        onChange={event => {
          const n = readPoints(event.target.value)
          if (n === null) invalid()
          else change(n)
        }}/>
      <button type="button" aria-label={'إنقاص نقطة ' + label} onClick={() => change(Math.max(0, value - 1))}><Minus/></button>
    </div>
    <div className="shortcuts">
      {[16,26,44].map(n => <button type="button" key={n} aria-label={n+' '+label}
        aria-pressed={value === n} onClick={() => change(value === n ? 0 : n)}>{n}</button>)}
    </div>
  </div>
}

function RoundList({rounds}: {rounds: Pair[]}) {
  return !rounds.length ? <p>لا توجد جولات بعد</p> :
    <table>
      <thead><tr><th>الجولة</th>{teams.map(t => <th key={t}><Suit team={t}/>{names[t]}</th>)}</tr></thead>
      <tbody>{rounds.map(([us,them], i) => <tr key={i}><th scope="row">{i+1}</th><td>{us}</td><td>{them}</td></tr>).reverse()}</tbody>
    </table>
}

function History({rounds, undo}: {rounds: Pair[], undo: () => void}) {
  const sheet = useRef<HTMLDialogElement>(null)
  return <section className="history">
    <div className="history-header">
      <h2><Clock3/>سجل الجولات</h2>
      <button className="show-history" aria-haspopup="dialog" onClick={() => sheet.current?.showModal()}>
        <Clock3/>سجل الجولات<ChevronUp/>
      </button>
      <button disabled={!rounds.length} onClick={undo}><Undo2/>تراجع</button>
    </div>
    <div className="inline-history"><RoundList rounds={rounds}/></div>
    <dialog ref={sheet} aria-labelledby="history-title" className="history-dialog">
      <div className="history-header">
        <h2 id="history-title"><Clock3/>سجل الجولات</h2>
        <button aria-label="إغلاق" onClick={() => sheet.current?.close()}><X/></button>
      </div>
      <RoundList rounds={rounds}/>
    </dialog>
  </section>
}

function App() {
  const [{rounds, draft, dark}, setGame] = useState(restore)
  const [error, setError] = useState('')
  const dialog = useRef<HTMLDialogElement>(null)
  const scores = totals(rounds)
  const won = winner(scores)
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify({rounds,draft,dark}))
    } catch { /* In-memory play remains available in private browsing. */ }
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#191b19' : '#faf8f3')
  }, [rounds,draft,dark])

  function setDraft(t: Team, value: number) {
    const next: Pair = [...draft]
    next[t] = value
    setGame({rounds, draft: next, dark})
    setError('')
  }

  function update(next: Pair[]) {
    setGame({rounds: next, draft: [0,0], dark})
    setError('')
  }

  return <main>
    <div className="score-half">
      <header>
        <h1><Cards/>بلوت</h1>
        <div className="tools">
          <button onClick={() => dialog.current?.showModal()}><RotateCcw/>صكة جديدة</button>
          <span/>
          <button aria-label={dark ? 'الوضع النهاري' : 'الوضع الليلي'}
            onClick={() => setGame({rounds, draft, dark: !dark})}>{dark ? <Sun/> : <Moon/>}</button>
        </div>
      </header>
      <Scoreboard scores={scores} won={won}/>
    </div>
    <div className="control-half">
      {won === null ?
        <form onSubmit={event => {
          event.preventDefault()
          if (event.currentTarget.querySelector('dialog[open]')) return
          if (document.activeElement instanceof HTMLInputElement) document.activeElement.blur()
          if (!draft.some(Boolean)) return setError('أدخل نقاط الجولة أولًا')
          setGame(game => ({...game, rounds: addRound(game.rounds, game.draft), draft: [0, 0]}))
          setError('')
        }}>
          {scores[0] === scores[1] && scores[0] >= TARGET &&
            <p className="tie" role="status">تعادل! سجّلوا جولة فاصلة</p>}
          <div className="fields">{teams.map(t => <PointEntry key={t} team={t} value={draft[t]}
            change={n => setDraft(t,n)} invalid={() => setError('أدخل عددًا صحيحًا بين 0 و999')}/>)}</div>
          {error && <p className="error" role="alert">{error}</p>}
          <div className="round-actions">
            <button className="primary" type="submit"><Check/>تسجيل</button>
            <CardCalculator apply={points => {setGame({rounds, draft: points, dark}); setError('')}}/>
          </div>
        </form> :
        <Result scores={scores} won={won} restart={() => dialog.current?.showModal()}/>}
      <History rounds={rounds} undo={() => update(rounds.slice(0,-1))}/>
    </div>
    <dialog ref={dialog} aria-labelledby="confirm">
      <h2 id="confirm">نبدأ صكة جديدة؟</h2>
      <p>بتنمسح النقاط وسجل الجولات.</p>
      <div className="actions">
        <button onClick={() => dialog.current?.close()}>إلغاء</button>
        <button className="primary" onClick={() => {update([]); dialog.current?.close()}}>صكة جديدة</button>
      </div>
    </dialog>
  </main>
}

createRoot(document.getElementById('root')!).render(<App/>)
