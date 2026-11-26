import { useEffect, useMemo, useState } from 'react'
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Building2, CheckCircle2, ChevronDown, Download, FileText, Image as ImageIcon, LayoutDashboard, Search, TrendingUp, Users } from 'lucide-react'
import './App.css'
import { calculateGeographyPerformance, calculateMetrics, generateReviewSummary, monthMovement } from './analytics'
import { loadEvidence, loadGrantFinance, loadGrantPerformance, loadPblData } from './dataLoader'
import type { EvidenceRecord, GrantFinance, GrantPerformance, PblResponse } from './types'

const formatPercent = (value: number) => `${value.toFixed(1)}%`

function App() {
  const [pbl, setPbl] = useState<PblResponse[]>([])
  const [grantFinance, setGrantFinance] = useState<GrantFinance[]>([])
  const [grantPerformance, setGrantPerformance] = useState<GrantPerformance[]>([])  
  const [evidence, setEvidence] = useState<EvidenceRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [view, setView] = useState<'program' | 'grants'>('program')
  const [month, setMonth] = useState('2025-09')
  const [district, setDistrict] = useState('All districts')
  const [block, setBlock] = useState('All blocks')
  const [grade, setGrade] = useState('All grades')
  const [subject, setSubject] = useState('All subjects')
  const [grantId, setGrantId] = useState('')
  const [grantMonth, setGrantMonth] = useState('2025-09')
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [copyMessage, setCopyMessage] = useState('')

  useEffect(() => {
    Promise.all([loadPblData(), loadGrantFinance(), loadGrantPerformance(), loadEvidence()])
      .then(([pblRows, finance, performance, evidenceRows]) => {
        setPbl(pblRows)
        setGrantFinance(finance)
        setGrantPerformance(performance)
        setEvidence(evidenceRows)
        setGrantId(performance[0]?.grantId ?? '')
      })
      .catch((reason) => setError(reason instanceof Error ? reason.message : 'Unable to load data'))
      .finally(() => setLoading(false))
  }, [])

  const months = useMemo(() => [...new Set(pbl.map((row) => row.reportingMonth))].sort(), [pbl])
  const districts = useMemo(() => [...new Set(pbl.map((row) => row.district))].sort(), [pbl])
  const blocks = useMemo(() => [...new Set(pbl.filter((row) => district === 'All districts' || row.district === district).map((row) => row.block))].sort(), [pbl, district])
  const subjects = useMemo(() => [...new Set(pbl.map((row) => row.subject))].filter((value) => value && value !== 'Not applicable').sort(), [pbl])

  const filtered = useMemo(() => pbl.filter((row) =>
    row.reportingMonth === month
    && (district === 'All districts' || row.district === district)
    && (block === 'All blocks' || row.block === block)
    && (subject === 'All subjects' || row.subject === subject)
    && (grade === 'All grades' || row.classes.includes(grade.replace('Class ', '')))
    && (!searchQuery.trim() || `${row.schoolName} ${row.district} ${row.block} ${row.subject}`.toLowerCase().includes(searchQuery.trim().toLowerCase()))
  ), [pbl, month, district, block, subject, grade, searchQuery])

  const metrics = useMemo(() => calculateMetrics(filtered), [filtered])
  const previousMonth = months[months.indexOf(month) - 1]
  const previousFiltered = useMemo(() => pbl.filter((row) =>
    row.reportingMonth === previousMonth
    && (district === 'All districts' || row.district === district)
    && (block === 'All blocks' || row.block === block)
    && (subject === 'All subjects' || row.subject === subject)
    && (grade === 'All grades' || row.classes.includes(grade.replace('Class ', '')))
  ), [pbl, previousMonth, district, block, subject, grade])
  const previousMetrics = useMemo(() => calculateMetrics(previousFiltered), [previousFiltered])

  const districtPerformance = useMemo(() => calculateGeographyPerformance(filtered, 'district'), [filtered])
  const blockPerformance = useMemo(() => calculateGeographyPerformance(filtered, 'block'), [filtered])
  const trend = useMemo(() => months.map((trendMonth) => {
    const monthRows = pbl.filter((row) => row.reportingMonth === trendMonth
      && (district === 'All districts' || row.district === district)
      && (block === 'All blocks' || row.block === block)
      && (subject === 'All subjects' || row.subject === subject)
      && (grade === 'All grades' || row.classes.includes(grade.replace('Class ', ''))))
    const values = calculateMetrics(monthRows)
    return { month: trendMonth.slice(5), participation: values.participationRate, attendance: values.attendanceRate, evidence: values.evidenceRate }
  }), [pbl, months, district, block, subject, grade])

  const summary = useMemo(() => generateReviewSummary(metrics, previousMetrics, filtered), [metrics, previousMetrics, filtered])
  const grantIds = [...new Set(grantPerformance.map((row) => row.grantId))]
  const grantMonths = [...new Set(grantPerformance.filter((row) => row.grantId === grantId).map((row) => row.reportingMonth))].sort()
  const selectedGrant = grantPerformance.find((row) => row.grantId === grantId && row.reportingMonth === grantMonth)
  const selectedFinance = grantFinance.filter((row) => row.grantId === grantId && row.reportingMonth === grantMonth)
  const selectedEvidence = evidence.filter((row) => row.grantId === grantId && row.reportingMonth === grantMonth)

  const resetFilters = () => {
    setDistrict('All districts'); setBlock('All blocks'); setGrade('All grades'); setSubject('All subjects')
  }

  const exportSummary = () => {
    const text = `${summary.achievements.join('\n')}\n\n${summary.changes.join('\n')}\n\nRisks:\n${summary.risks.join('\n')}\n\nDiscussion prompts:\n${summary.prompts.join('\n')}`
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).then(() => setCopyMessage('Summary copied')).catch(() => setCopyMessage('Clipboard unavailable'))
    } else {
      const field = document.createElement('textarea')
      field.value = text
      field.style.position = 'fixed'
      field.style.opacity = '0'
      document.body.appendChild(field)
      field.select()
      const copied = document.execCommand('copy')
      field.remove()
      setCopyMessage(copied ? 'Summary copied' : 'Clipboard unavailable')
    }
    window.setTimeout(() => setCopyMessage(''), 2400)
  }

  if (loading) return <main className="loading"><div className="loader" /><p>Preparing program intelligence…</p></main>
  if (error) return <main className="loading error">Unable to load the local CSV data: {error}</main>

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand"><div className="brand-mark">M</div><div><strong>Mantra4Change</strong><span>Program Intelligence</span></div></div>
        <nav>
          <button className={view === 'program' ? 'active' : ''} onClick={() => setView('program')}><LayoutDashboard size={18} />Program review</button>
          <button className={view === 'grants' ? 'active' : ''} onClick={() => setView('grants')}><FileText size={18} />Grant reporting</button>
        </nav>
        <div className="sidebar-foot"><span className="data-dot" />Synthetic assessment data</div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div><p className="eyebrow">{view === 'program' ? 'PBL implementation overview' : 'Evidence-based reporting'}</p><h1>{view === 'program' ? 'Program review' : 'Grant reporting assistant'}</h1></div>
          <div className="top-actions">{searchOpen && <input className="search-input" autoFocus aria-label="Search schools and locations" placeholder="Search schools, districts…" value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} />}<button className="icon-button" title="Search" aria-label="Toggle search" aria-expanded={searchOpen} onClick={() => { setSearchOpen((open) => !open); if (searchOpen) setSearchQuery('') }}><Search size={18} /></button><div className="avatar" aria-label="User RM">RM</div></div>
        </header>

        {view === 'program' ? (
          <>
            <section className="filter-bar">
              <Select label="Reporting month" value={month} onChange={setMonth} options={months} />
              <Select label="District" value={district} onChange={(value) => { setDistrict(value); setBlock('All blocks') }} options={['All districts', ...districts]} />
              <Select label="Block" value={block} onChange={setBlock} options={['All blocks', ...blocks]} />
              <Select label="Grade" value={grade} onChange={setGrade} options={['All grades', 'Class 6', 'Class 7', 'Class 8']} />
              <Select label="Subject" value={subject} onChange={setSubject} options={['All subjects', ...subjects]} />
              <button className="reset-button" onClick={resetFilters}>Reset</button>
            </section>

            <section className="kpi-grid">
              <Kpi icon={<Building2 />} label="Schools in scope" value={metrics.totalSchools.toLocaleString()} change="Current selection" tone="blue" />
              <Kpi icon={<Users />} label="Participating schools" value={metrics.participating.toLocaleString()} change={`${formatPercent(metrics.participationRate)} of schools`} tone="green" />
              <Kpi icon={<CheckCircle2 />} label="Evidence submitted" value={formatPercent(metrics.evidenceRate)} change={`${metrics.evidenceSubmitted} of ${metrics.totalSchools} schools`} tone="purple" />
              <Kpi icon={<TrendingUp />} label="Attendance rate" value={formatPercent(metrics.attendanceRate)} change={`${monthMovement(metrics.attendanceRate, previousMetrics.attendanceRate) >= 0 ? '+' : ''}${monthMovement(metrics.attendanceRate, previousMetrics.attendanceRate).toFixed(1)} pp vs prior month`} tone="orange" />
              <Kpi icon={<Users />} label="Total enrollment" value={metrics.enrollment.toLocaleString()} change="Students in selected schools" tone="blue" />
              <Kpi icon={<CheckCircle2 />} label="Total attendance" value={metrics.attendance.toLocaleString()} change="Students present in PBL sessions" tone="green" />
            </section>

            <section className="dashboard-grid">
              <article className="card trend-card">
                <CardHeader title="Implementation trend" subtitle="Participation and attendance across reporting months" />
                <div className="chart-wrap"><ResponsiveContainer width="100%" height="100%"><AreaChart data={trend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}><defs><linearGradient id="participation" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#3e62ad" stopOpacity={0.25}/><stop offset="95%" stopColor="#3e62ad" stopOpacity={0}/></linearGradient></defs><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf0f5"/><XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill:'#7d8696', fontSize:12 }}/><YAxis domain={[0,100]} axisLine={false} tickLine={false} tick={{ fill:'#7d8696', fontSize:12 }} /><Tooltip formatter={(value) => formatPercent(Number(value))}/><Area type="monotone" dataKey="participation" name="Participation" stroke="#3e62ad" strokeWidth={2.5} fill="url(#participation)"/><Area type="monotone" dataKey="attendance" name="Attendance" stroke="#e79a3b" strokeWidth={2} fill="transparent"/><Line type="monotone" dataKey="evidence" name="Evidence submitted" stroke="#4a9b79" strokeWidth={2} dot={false}/></AreaChart></ResponsiveContainer></div>
              </article>

              <article className="card priority-card">
                <CardHeader title="Priority districts" subtitle="Ranked by attendance performance" />
                <div className="rank-list">
                  <p className="rank-group-label">Needs follow-up · lowest attendance</p>
                  {[...districtPerformance].sort((a,b) => a.attendanceRate - b.attendanceRate).slice(0,3).map((item, index) => <div className="rank-row" key={`low-${item.name}`}><span className="rank-number priority">{index + 1}</span><div className="rank-name"><strong>{item.name}</strong><span>{item.participating} participating of {item.totalSchools} schools</span></div><div className="rank-status"><strong>{formatPercent(item.attendanceRate)}</strong><span className={`risk ${item.risk.toLowerCase().replace(' ','-')}`}>{item.risk}</span></div></div>)}
                  <p className="rank-group-label top-performers">Strongest · highest attendance</p>
                  {[...districtPerformance].sort((a,b) => b.attendanceRate - a.attendanceRate).slice(0,2).map((item, index) => <div className="rank-row high-row" key={`high-${item.name}`}><span className="rank-number high">{index + 1}</span><div className="rank-name"><strong>{item.name}</strong><span>{item.participating} participating of {item.totalSchools} schools</span></div><div className="rank-status"><strong>{formatPercent(item.attendanceRate)}</strong><span className={`risk ${item.risk.toLowerCase().replace(' ','-')}`}>{item.risk}</span></div></div>)}
                </div>
              </article>
            </section>

            <section className="lower-grid">
              <article className="card block-card">
                <CardHeader title="Block performance" subtitle="Attendance rate across blocks in this selection" />
                <div className="block-chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={blockPerformance.slice(0, 8)} margin={{ top: 10, right: 5, left: -25, bottom: 35 }}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf0f5"/><XAxis dataKey="name" axisLine={false} tickLine={false} angle={-35} textAnchor="end" interval={0} tick={{ fill:'#7d8696', fontSize:10 }}/><YAxis domain={[0,100]} axisLine={false} tickLine={false} tick={{ fill:'#7d8696', fontSize:11 }}/><Tooltip formatter={(value) => formatPercent(Number(value))}/><Bar dataKey="attendanceRate" name="Attendance" fill="#4f71b5" radius={[5,5,0,0]} /></BarChart></ResponsiveContainer></div>
              </article>

              <article className="card summary-card">
                <div className="summary-head"><CardHeader title="Review summary" subtitle="Key signals for the monthly review" /><div className="copy-actions"><button className="copy-button" onClick={exportSummary}><Download size={15}/>{copyMessage || 'Copy summary'}</button></div></div>
                <div className="summary-section"><h4>Achievements</h4>{summary.achievements.map((item) => <p key={item}>{item}</p>)}</div>
                <div className="summary-section movement-section"><h4>Month over month</h4>{summary.changes.map((item) => <p className={item.includes('-') ? 'negative' : 'positive'} key={item}>{item}</p>)}</div>
                <div className="summary-section risk-section"><h4>Risks & priorities</h4>{summary.risks.map((item) => <p key={item}>{item}</p>)}</div>
                <div className="prompt-box"><strong>Discussion prompts</strong>{summary.prompts.map((item) => <span key={item}>{item}</span>)}</div>
              </article>
            </section>
          </>
        ) : (
          <section className="grant-layout">
            <div className="grant-controls card">
              <Select label="Grant" value={grantId} onChange={(value) => { setGrantId(value); setGrantMonth('2025-09') }} options={grantIds} />
              <Select label="Reporting month" value={grantMonth} onChange={setGrantMonth} options={grantMonths.length ? grantMonths : ['2025-09']} />
              {selectedGrant && <span className={`report-status ${selectedGrant.reportStatus.toLowerCase().replaceAll(' ','-')}`}>{selectedGrant.reportStatus}</span>}
            </div>

            {selectedGrant ? (
              <>
                <section className="grant-kpis">
                  <Kpi icon={<CheckCircle2 />} label="PBL completion" value={formatPercent(selectedGrant.completionRate)} change={`${selectedGrant.completedPbl} of ${selectedGrant.sampledSchools} schools`} tone="green" />
                  <Kpi icon={<FileText />} label="Evidence submission" value={formatPercent(selectedGrant.evidenceRate)} change={`${selectedGrant.schoolsWithEvidence} schools`} tone="purple" />
                  <Kpi icon={<Users />} label="Attendance" value={formatPercent(selectedGrant.attendanceRate)} change={`${selectedGrant.totalAttendance.toLocaleString()} students present`} tone="orange" />
                  <Kpi icon={<TrendingUp />} label="Finance utilization" value={formatPercent(selectedFinance.reduce((sum, row) => sum + row.cumulativeUtilized, 0) / selectedFinance.reduce((sum, row) => sum + row.approvedBudget, 0) * 100)} change={`${selectedFinance.reduce((sum, row) => sum + row.cumulativeUtilized, 0)} cumulative units`} tone="blue" />
                </section>

                <section className="grant-grid">
                  <article className="card grant-facts">
                    <CardHeader title="Computed grant facts" subtitle="Structured facts used in the report preview" />
                    <div className="fact-list">
                      <Fact label="Completion rate" value={formatPercent(selectedGrant.completionRate)} />
                      <Fact label="Evidence submission" value={formatPercent(selectedGrant.evidenceRate)} />
                      <Fact label="Attendance rate" value={formatPercent(selectedGrant.attendanceRate)} />
                      <Fact label="Grant risk" value={selectedGrant.riskStatus} />
                      <Fact label="Milestones" value={selectedGrant.milestoneSummary} wide />
                    </div>
                    <div className="finance-table"><h4>Finance utilization</h4>{selectedFinance.map((row) => <div key={row.budgetLine}><span>{row.budgetLine}</span><strong>{row.cumulativeUtilized} / {row.approvedBudget}</strong><em>{row.financeNote}</em></div>)}</div>
                  </article>

                  <article className="card report-preview">
                    <CardHeader title="Report-ready section" subtitle="Deterministic fallback · generated from selected facts" />
                    <div className="report-copy">
                      <p>In <strong>{selectedGrant.reportingMonth}</strong>, <strong>{selectedGrant.grantName}</strong> reached <strong>{formatPercent(selectedGrant.completionRate)}</strong> PBL completion, <strong>{formatPercent(selectedGrant.evidenceRate)}</strong> evidence submission, and <strong>{formatPercent(selectedGrant.attendanceRate)}</strong> attendance. The overall status was <strong>{selectedGrant.riskStatus}</strong>.</p>
                      <p>{selectedGrant.riskStatus === 'On Track' ? 'Implementation remained aligned with the reporting thresholds.' : `Follow-up is needed for ${selectedGrant.attendanceRate < 60 ? 'attendance and evidence submission' : 'evidence submission and delivery consistency'}.`}</p>
                    </div>
                    <div className="source-facts"><strong>Source facts</strong><span>Completion {formatPercent(selectedGrant.completionRate)}</span><span>Evidence {formatPercent(selectedGrant.evidenceRate)}</span><span>Attendance {formatPercent(selectedGrant.attendanceRate)}</span></div>
                  </article>
                </section>

                <section className="card evidence-card">
                  <CardHeader title="Linked evidence & media" subtitle="Assets provided for the selected grant and month" />
                  {selectedEvidence.length ? <div className="evidence-grid">{selectedEvidence.map((record) => <article key={record.recordId}><div className="evidence-image"><img src={`/${record.relativePath}`} alt="" onError={(event) => { event.currentTarget.style.display = 'none' }} /><ImageIcon size={22}/></div><div><strong>{record.title}</strong><p>{record.caption}</p><span>{record.recordId} · {record.district}</span></div></article>)}</div> : <p className="empty-state">No indexed evidence assets match this grant and month.</p>}
                </section>
              </>
            ) : <div className="card empty-state">Select a grant and reporting month.</div>}
          </section>
        )}
      </main>
    </div>
  )
}

function Select({ label, value, onChange, options }: { label: string; value: string; onChange: (value: string) => void; options: string[] }) {
  return <label className="select-control"><span>{label}</span><div><select value={value} onChange={(event) => onChange(event.target.value)}>{options.map((option) => <option key={option}>{option}</option>)}</select><ChevronDown size={14}/></div></label>
}

function Kpi({ icon, label, value, change, tone }: { icon: React.ReactNode; label: string; value: string; change: string; tone: string }) {
  return <article className="kpi-card"><div className={`kpi-icon ${tone}`}>{icon}</div><div><p>{label}</p><strong>{value}</strong><span>{change}</span></div></article>
}

function CardHeader({ title, subtitle }: { title: string; subtitle: string }) {
  return <div className="card-header"><div><h3>{title}</h3><p>{subtitle}</p></div></div>
}

function Fact({ label, value, wide }: { label: string; value: string; wide?: boolean }) {
  return <div className={wide ? 'fact wide' : 'fact'}><span>{label}</span><strong>{value}</strong></div>
}

export default App
