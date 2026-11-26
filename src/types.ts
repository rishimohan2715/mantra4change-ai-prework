export type PblResponse = {
  reportingMonth: string
  schoolName: string
  schoolCode: string
  district: string
  block: string
  conducted: 'Yes' | 'No' | string
  evidence: 'Yes' | 'No' | string
  classes: string
  subject: string
  totalEnrollment: number
  totalAttendance: number
  attendanceRate: number
  riskStatus: string
}

export type GrantFinance = {
  grantId: string
  donor: string
  grantName: string
  reportingMonth: string
  budgetLine: string
  approvedBudget: number
  monthlyUtilized: number
  cumulativeUtilized: number
  utilizationRate: number
  financeNote: string
}

export type GrantPerformance = {
  grantId: string
  donor: string
  grantName: string
  reportingMonth: string
  reportStatus: string
  sampledSchools: number
  completedPbl: number
  completionRate: number
  schoolsWithEvidence: number
  evidenceRate: number
  totalEnrollment: number
  totalAttendance: number
  attendanceRate: number
  riskStatus: string
  milestoneSummary: string
  draftText: string
}

export type EvidenceRecord = {
  recordId: string
  recordType: string
  grantId: string
  reportingMonth: string
  district: string
  title: string
  caption: string
  fileName: string
  relativePath: string
  usageNote: string
}

export type RiskLevel = 'On Track' | 'Behind' | 'At Risk' | 'Critical'
