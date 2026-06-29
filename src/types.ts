export type CaseKind = 'planner' | 'reviewer' | 'controller'

export type EvalCase = {
  id: string
  title: string
  kind: CaseKind
  input: Record<string, unknown>
  expected: {
    decision: string
    mustMention?: string[]
    mustNotMention?: string[]
  }
  rubric: string[]
}

export type EvalResult = {
  id: string
  title: string
  kind: CaseKind
  expected: string
  actual: string
  passed: boolean
  notes: string[]
}

