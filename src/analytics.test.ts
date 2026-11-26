import { describe, expect, it } from 'vitest'
import { calculateMetrics, classifyRisk, monthMovement, percentage } from './analytics'
import type { PblResponse } from './types'

const rows: PblResponse[] = [
  { reportingMonth:'2025-09', schoolName:'A', schoolCode:'1', district:'District A', block:'Block 1', conducted:'Yes', evidence:'Yes', classes:'Classes 6, 7 and 8', subject:'Math and Science', totalEnrollment:100, totalAttendance:80, attendanceRate:80, riskStatus:'On Track' },
  { reportingMonth:'2025-09', schoolName:'B', schoolCode:'2', district:'District A', block:'Block 1', conducted:'No', evidence:'No', classes:'Not conducted', subject:'Not applicable', totalEnrollment:50, totalAttendance:20, attendanceRate:40, riskStatus:'Critical' },
]

describe('program analytics', () => {
  it('classifies risk using assignment thresholds', () => {
    expect(classifyRisk(75)).toBe('On Track')
    expect(classifyRisk(74.9)).toBe('Behind')
    expect(classifyRisk(60)).toBe('Behind')
    expect(classifyRisk(59.9)).toBe('At Risk')
    expect(classifyRisk(35)).toBe('At Risk')
    expect(classifyRisk(34.9)).toBe('Critical')
  })

  it('calculates filtered KPI metrics', () => {
    const metrics = calculateMetrics(rows)
    expect(metrics.totalSchools).toBe(2)
    expect(metrics.participationRate).toBe(50)
    expect(metrics.evidenceRate).toBe(50)
    expect(metrics.attendanceRate).toBeCloseTo(66.6667)
  })

  it('handles zero denominators and month movement', () => {
    expect(percentage(4, 0)).toBe(0)
    expect(monthMovement(82, 75)).toBe(7)
  })
})
