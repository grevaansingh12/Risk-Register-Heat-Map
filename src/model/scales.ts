import type { Level, ThreatSource, Treatment, Status } from './types'

export const LEVELS: Level[] = [1, 2, 3, 4, 5]

/**
 * Likelihood that the risk event happens in a year. Qualitative wording follows
 * NIST SP 800-30 Rev. 1 (Table G-5); the probability bands and the annual rate of
 * occurrence (ARO) used for dollars are Harborline's own convention.
 */
export const LIKELIHOOD: Record<Level, { name: string; words: string; band: string; aro: number }> = {
  5: { name: 'Very high', words: 'Almost certain', band: 'over 80% a year', aro: 0.9 },
  4: { name: 'High', words: 'Highly likely', band: '50–80% a year', aro: 0.65 },
  3: { name: 'Moderate', words: 'Somewhat likely', band: '20–50% a year', aro: 0.35 },
  2: { name: 'Low', words: 'Unlikely', band: '5–20% a year', aro: 0.12 },
  1: { name: 'Very low', words: 'Highly unlikely', band: 'under 5% a year', aro: 0.03 },
}

/**
 * Impact of one occurrence. Wording follows NIST SP 800-30 Rev. 1 (Table H-3);
 * the dollar bands are Harborline's own convention for a mid-size fintech.
 */
export const IMPACT: Record<Level, { name: string; words: string; band: string; min: number; max: number }> = {
  1: { name: 'Very low', words: 'Negligible adverse effect', band: 'under $100K', min: 0, max: 100_000 },
  2: { name: 'Low', words: 'Limited adverse effect', band: '$100K–$500K', min: 100_000, max: 500_000 },
  3: { name: 'Moderate', words: 'Serious adverse effect', band: '$500K–$2M', min: 500_000, max: 2_000_000 },
  4: { name: 'High', words: 'Severe or catastrophic effect', band: '$2M–$8M', min: 2_000_000, max: 8_000_000 },
  5: { name: 'Very high', words: 'Multiple severe or catastrophic effects', band: 'over $8M', min: 8_000_000, max: Infinity },
}

export type BandKey = 'vl' | 'l' | 'm' | 'h' | 'vh'

/** Risk level from score (likelihood × impact). */
export const BANDS: { key: BandKey; name: string; min: number; max: number }[] = [
  { key: 'vl', name: 'Very low', min: 1, max: 2 },
  { key: 'l', name: 'Low', min: 3, max: 4 },
  { key: 'm', name: 'Moderate', min: 5, max: 9 },
  { key: 'h', name: 'High', min: 10, max: 16 },
  { key: 'vh', name: 'Very high', min: 20, max: 25 },
]

export const THREATS: { value: ThreatSource; hint: string }[] = [
  { value: 'Adversarial', hint: 'People or groups acting on purpose: criminals, insiders, nation states' },
  { value: 'Accidental', hint: 'Mistakes by staff, admins or vendors' },
  { value: 'Structural', hint: 'Failures of equipment, software or process' },
  { value: 'Environmental', hint: 'Natural or infrastructure events: flood, fire, power' },
]

export const TREATMENTS: { value: Treatment; hint: string }[] = [
  { value: 'Mitigate', hint: 'Add or improve controls' },
  { value: 'Transfer', hint: 'Share the loss: insurance, contract terms' },
  { value: 'Avoid', hint: 'Stop the activity that creates the risk' },
  { value: 'Accept', hint: 'Live with it, with a signed and dated acceptance' },
]

export const STATUSES: Status[] = ['In treatment', 'Monitoring', 'Accepted', 'Closed']

/** NIST Cybersecurity Framework 2.0 functions and categories. */
export const CSF_FUNCTIONS: { code: string; name: string }[] = [
  { code: 'GV', name: 'Govern' },
  { code: 'ID', name: 'Identify' },
  { code: 'PR', name: 'Protect' },
  { code: 'DE', name: 'Detect' },
  { code: 'RS', name: 'Respond' },
  { code: 'RC', name: 'Recover' },
]

export const CSF_CATEGORIES: { code: string; name: string }[] = [
  { code: 'GV.OC', name: 'Organizational Context' },
  { code: 'GV.RM', name: 'Risk Management Strategy' },
  { code: 'GV.RR', name: 'Roles, Responsibilities, and Authorities' },
  { code: 'GV.PO', name: 'Policy' },
  { code: 'GV.OV', name: 'Oversight' },
  { code: 'GV.SC', name: 'Cybersecurity Supply Chain Risk Management' },
  { code: 'ID.AM', name: 'Asset Management' },
  { code: 'ID.RA', name: 'Risk Assessment' },
  { code: 'ID.IM', name: 'Improvement' },
  { code: 'PR.AA', name: 'Identity Management, Authentication, and Access Control' },
  { code: 'PR.AT', name: 'Awareness and Training' },
  { code: 'PR.DS', name: 'Data Security' },
  { code: 'PR.PS', name: 'Platform Security' },
  { code: 'PR.IR', name: 'Technology Infrastructure Resilience' },
  { code: 'DE.CM', name: 'Continuous Monitoring' },
  { code: 'DE.AE', name: 'Adverse Event Analysis' },
  { code: 'RS.MA', name: 'Incident Management' },
  { code: 'RS.AN', name: 'Incident Analysis' },
  { code: 'RS.CO', name: 'Incident Response Reporting and Communication' },
  { code: 'RS.MI', name: 'Incident Mitigation' },
  { code: 'RC.RP', name: 'Incident Recovery Plan Execution' },
  { code: 'RC.CO', name: 'Incident Recovery Communication' },
]

export const csfName = (code: string) => CSF_CATEGORIES.find((c) => c.code === code)?.name ?? code
export const csfFunctionName = (code: string) =>
  CSF_FUNCTIONS.find((f) => f.code === code.slice(0, 2))?.name ?? code.slice(0, 2)

export const SOURCES = [
  { label: 'NIST SP 800-30 Rev. 1, Guide for Conducting Risk Assessments', href: 'https://csrc.nist.gov/pubs/sp/800/30/r1/final' },
  { label: 'NIST SP 800-39, Managing Information Security Risk', href: 'https://csrc.nist.gov/pubs/sp/800/39/final' },
  { label: 'NIST Cybersecurity Framework (CSF) 2.0', href: 'https://www.nist.gov/cyberframework' },
]
