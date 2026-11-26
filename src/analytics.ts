import type { PblResponse, RiskLevel } from './types'

export function classifyRisk(value: number): RiskLevel {
  if (value >= 75) return 'On Track'
  if (value >= 60) return 'Behind'
  if (value >= 35) return 'At Risk'
  return 'Critical'
}

export function percentage(numerator: number, denominator: number): number {
  return denominator ? (numerator / denominator) * 100 : 0
}

export function calculateMetrics(rows: PblResponse[]) {
  const totalSchools = rows.length
  const participating = rows.filter((row) => row.conducted === 'Yes').length
  const evidence = rows.filter((row) => row.evidence === 'Yes').length
  const enrollment = rows.reduce((sum, row) => sum + row.totalEnrollment, 0)
  const attendance = rows.reduce((sum, row) => sum + row.totalAttendance, 0)
  const attendanceRate = rows.length
    ? rows.reduce((sum, row) => sum + row.attendanceRate * Math.max(row.totalEnrollment, 1), 0)
      / rows.reduce((sum, row) => sum + Math.max(row.totalEnrollment, 1), 0)
    : 0

  return {
    totalSchools,
    participating,
    participationRate: percentage(participating, totalSchools),
    evidenceSubmitted: evidence,
    evidenceRate: percentage(evidence, totalSchools),
    enrollment,
    attendance,
    attendanceRate,
  }
}

export function calculateGeographyPerformance(rows: PblResponse[], key: 'district' | 'block') {
  const grouped = new Map<string, PblResponse[]>()
  rows.forEach((row) => {
    const name = row[key]
    grouped.set(name, [...(grouped.get(name) ?? []), row])
  })

  return [...grouped.entries()].map(([name, geographyRows]) => {
    const metrics = calculateMetrics(geographyRows)
    return { name, ...metrics, risk: classifyRisk(metrics.attendanceRate) }
  }).sort((a, b) => b.attendanceRate - a.attendanceRate)
}

export function monthMovement(current: number, previous: number) {
  return current - previous
}

export function generateReviewSummary(
  metrics: ReturnType<typeof calculateMetrics>,
  priorMetrics: ReturnType<typeof calculateMetrics>,
  geographyRows: PblResponse[],
) {
  const districts = calculateGeographyPerformance(geographyRows, 'district')
  const priority = districts.filter((row) => row.risk === 'Critical' || row.risk === 'At Risk').slice(0, 3)
  const participationChange = monthMovement(metrics.participationRate, priorMetrics.participationRate)
  const attendanceChange = monthMovement(metrics.attendanceRate, priorMetrics.attendanceRate)

  return {
    achievements: [
      `${metrics.participating} of ${metrics.totalSchools} schools conducted PBL (${metrics.participationRate.toFixed(1)}%).`,
      `Evidence was submitted by ${metrics.evidenceRate.toFixed(1)}% of schools.`,
    ],
    changes: [
      `Participation changed ${participationChange >= 0 ? '+' : ''}${participationChange.toFixed(1)} percentage points month over month.`,
      `Attendance changed ${attendanceChange >= 0 ? '+' : ''}${attendanceChange.toFixed(1)} percentage points month over month.`,
    ],
    risks: priority.length
      ? priority.map((row) => `${row.name} is ${row.risk.toLowerCase()} at ${row.attendanceRate.toFixed(1)}% attendance.`)
      : ['No district is currently classified as Critical or At Risk based on attendance.'],
    prompts: [
      'Which blocks can strengthen evidence submission before the next review?',
      'What support was associated with the largest month-over-month attendance improvement?',
      'Which district-level follow-up should be assigned and tracked this month?',
    ],
  }
}
