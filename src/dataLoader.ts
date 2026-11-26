import Papa from 'papaparse'
import type { PblResponse, GrantFinance, GrantPerformance, EvidenceRecord } from './types'

async function fetchCsv<T>(path: string): Promise<T[]> {
  const response = await fetch(path)
  if (!response.ok) throw new Error(`Unable to load ${path}`)
  const text = await response.text()
  return Papa.parse<T>(text, { header: true, skipEmptyLines: true }).data
}

export async function loadPblData(): Promise<PblResponse[]> {
  const files = [
    'PBL_School_Response_Data_July_2025.csv',
    'PBL_School_Response_Data_August_2025.csv',
    'PBL_School_Response_Data_September_2025.csv',
  ]
  const rawRows = await Promise.all(files.map((file) => fetchCsv<Record<string, string>>(`/data/${file}`)))

  return rawRows.flat().map((row) => ({
    reportingMonth: row['Reporting Month'],
    schoolName: row['What is the name of your school?'],
    schoolCode: row["What is your school's synthetic school code?"],
    district: row['What is the name of your district?'],
    block: row['Block Details'],
    conducted: row['Was the PBL project conducted in your school this month?'],
    evidence: row['Was evidence submitted for the completed PBL project?'],
    classes: row['In which class/classes did you conduct the PBL project?'],
    subject: row['Which subject do you teach?'],
    totalEnrollment: Number(row['Derived: Total enrollment across Classes 6-8'] || 0),
    totalAttendance: Number(row['Derived: Total attendance across PBL Science and Math sessions'] || 0),
    attendanceRate: Number(row['Derived: Overall PBL attendance rate'] || 0) * 100,
    riskStatus: row['Derived: Risk status'],
  }))
}

export async function loadGrantFinance(): Promise<GrantFinance[]> {
  const rows = await fetchCsv<Record<string, string>>('/data/01_Grant_Profile_and_Finance.csv')
  return rows.map((row) => ({
    grantId: row.grant_id,
    donor: row.donor,
    grantName: row.grant_name,
    reportingMonth: row.reporting_month,
    budgetLine: row.budget_line,
    approvedBudget: Number(row.approved_budget_units || 0),
    monthlyUtilized: Number(row.monthly_utilized_units || 0),
    cumulativeUtilized: Number(row.cumulative_utilized_units || 0),
    utilizationRate: Number(row.cumulative_utilization_rate || 0) * 100,
    financeNote: row.finance_note,
  }))
}

export async function loadGrantPerformance(): Promise<GrantPerformance[]> {
  const rows = await fetchCsv<Record<string, string>>('/data/02_Grant_Performance_and_Report_Material.csv')
  return rows.map((row) => ({
    grantId: row.grant_id,
    donor: row.donor,
    grantName: row.grant_name,
    reportingMonth: row.reporting_month,
    reportStatus: row.report_status,
    sampledSchools: Number(row.sampled_school_records || 0),
    completedPbl: Number(row.schools_completed_pbl || 0),
    completionRate: Number(row.pbl_completion_rate || 0) * 100,
    schoolsWithEvidence: Number(row.schools_with_evidence || 0),
    evidenceRate: Number(row.evidence_submission_rate || 0) * 100,
    totalEnrollment: Number(row.total_enrollment || 0),
    totalAttendance: Number(row.total_attendance || 0),
    attendanceRate: Number(row.attendance_rate || 0) * 100,
    riskStatus: row.risk_status,
    milestoneSummary: row.milestone_summary,
    draftText: row.draft_report_text,
  }))
}

export async function loadEvidence(): Promise<EvidenceRecord[]> {
  const rows = await fetchCsv<Record<string, string>>('/data/03_Evidence_and_Media_Index.csv')
  return rows.map((row) => ({
    recordId: row.record_id,
    recordType: row.record_type,
    grantId: row.grant_id,
    reportingMonth: row.reporting_month,
    district: row.district,
    title: row.title,
    caption: row.summary_or_caption,
    fileName: row.file_name,
    relativePath: row.relative_path,
    usageNote: row.usage_note,
  }))
}
