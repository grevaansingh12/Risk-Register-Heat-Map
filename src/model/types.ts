export type Level = 1 | 2 | 3 | 4 | 5

/** One likelihood × impact position on the 5×5 grid. */
export type Score = { l: Level; i: Level }

/** NIST SP 800-30 Rev. 1 threat source types. */
export type ThreatSource = 'Adversarial' | 'Accidental' | 'Structural' | 'Environmental'

/** NIST SP 800-39 risk responses (share is written as transfer). */
export type Treatment = 'Mitigate' | 'Accept' | 'Transfer' | 'Avoid'

export type Status = 'In treatment' | 'Monitoring' | 'Accepted' | 'Closed'

export type Kri = {
  metric: string
  current: number
  threshold: number
  unit: '%' | 'count' | 'days'
  /** true when a higher reading is worse (most KRIs). */
  higherIsWorse: boolean
}

export type Acceptance = {
  by: string
  on: string
  expires: string
  rationale: string
}

export type HistoryEntry = { at: string; note: string }

export type Risk = {
  id: string
  ref: string
  title: string
  statement: string
  threat: ThreatSource
  /** NIST CSF 2.0 category code, e.g. PR.AA */
  csf: string
  owner: string
  inherent: Score
  residual: Score
  target: Score
  /** Single-loss expectancy in USD before controls; null when not estimated. */
  sleInherent: number | null
  /** Single-loss expectancy in USD with current controls. */
  sleResidual: number | null
  treatment: Treatment
  status: Status
  plan: string
  treatmentDue: string | null
  lastReviewed: string | null
  nextReview: string
  acceptance: Acceptance | null
  kri: Kri | null
  history: HistoryEntry[]
}

export type Register = {
  version: 1
  company: string
  /** Highest residual score the organisation accepts without a decision. */
  appetite: number
  risks: Risk[]
}
