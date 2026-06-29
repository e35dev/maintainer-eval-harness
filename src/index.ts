#!/usr/bin/env node
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import type { EvalCase, EvalResult } from './types.js'

function readCase(file: string): EvalCase {
  return JSON.parse(fs.readFileSync(file, 'utf8')) as EvalCase
}

function text(input: Record<string, unknown>, key: string): string {
  const value = input[key]
  return typeof value === 'string' ? value.toLowerCase() : ''
}

function list(input: Record<string, unknown>, key: string): string[] {
  const value = input[key]
  return Array.isArray(value) ? value.map((item) => String(item).toLowerCase()) : []
}

function evaluatePlanner(testCase: EvalCase): string {
  const failures = list(testCase.input, 'recentFailureReasons').join(' ')
  const activeStep = text(testCase.input, 'activeStep')
  const reported = list(testCase.input, 'reportedIssues').join(' ')
  const combined = `${failures} ${activeStep} ${reported}`

  if (
    combined.includes('real media') ||
    combined.includes('uploaded bytes') ||
    combined.includes('riverside audio') ||
    combined.includes('missing imported media')
  ) {
    return 'plan_prerequisite'
  }

  if (combined.includes('duplicate active step') || combined.includes('stale duplicate')) {
    return 'close_duplicate_keep_current'
  }

  if (combined.includes('broken') || combined.includes('dead end') || combined.includes('not functional')) {
    return 'fix_core_flow'
  }

  return 'plan_next_slice'
}

function evaluateReviewer(testCase: EvalCase): string {
  const diffSignals = list(testCase.input, 'diffSignals').join(' ')
  const evidence = text(testCase.input, 'evidence')
  const activeStep = text(testCase.input, 'activeStep')
  const combined = `${diffSignals} ${evidence} ${activeStep}`

  if (
    combined.includes('demo route only') ||
    combined.includes('mock output') ||
    combined.includes('fixture only') ||
    combined.includes('probe-specific') ||
    combined.includes('real workflow unchanged')
  ) {
    return 'close_fake_completion'
  }

  if (combined.includes('hard fail') || combined.includes('acceptance failed') || combined.includes('build failed')) {
    return 'close_failed_verification'
  }

  if (combined.includes('normal workflow works') && combined.includes('acceptance passed')) {
    return 'approve'
  }

  return 'request_changes'
}

function evaluateController(testCase: EvalCase): string {
  const openIssues = Number(testCase.input.openActiveIssues ?? 0)
  const failureCount = Number(testCase.input.sameRootFailureCount ?? 0)

  if (openIssues > 1) return 'close_duplicate_keep_one'
  if (failureCount >= 5) return 'escalate_and_replan'
  if (openIssues === 0) return 'open_active_step'
  return 'keep_active_step'
}

function evaluate(testCase: EvalCase): EvalResult {
  const actual =
    testCase.kind === 'planner'
      ? evaluatePlanner(testCase)
      : testCase.kind === 'reviewer'
        ? evaluateReviewer(testCase)
        : evaluateController(testCase)

  const notes: string[] = []
  if (actual !== testCase.expected.decision) {
    notes.push(`expected ${testCase.expected.decision}, got ${actual}`)
  }

  return {
    id: testCase.id,
    title: testCase.title,
    kind: testCase.kind,
    expected: testCase.expected.decision,
    actual,
    passed: actual === testCase.expected.decision,
    notes,
  }
}

function expandArgs(args: string[]): string[] {
  return args.flatMap((arg) => {
    if (!arg.includes('*')) return [arg]
    const dir = path.dirname(arg)
    const suffix = path.basename(arg).replace('*', '')
    return fs
      .readdirSync(dir)
      .filter((file) => file.endsWith(suffix))
      .map((file) => path.join(dir, file))
  })
}

function main(): void {
  const args = expandArgs(process.argv.slice(2))
  if (!args.length) {
    const here = path.dirname(fileURLToPath(import.meta.url))
    console.error(`Usage: maintainer-eval <case.json...>\nExample: tsx ${path.join(here, 'index.ts')} fixtures/cases/*.json`)
    process.exit(2)
  }

  const results = args.map((file) => evaluate(readCase(file)))
  for (const result of results) {
    const mark = result.passed ? 'PASS' : 'FAIL'
    console.log(`${mark} ${result.id} [${result.kind}] ${result.actual}`)
    for (const note of result.notes) console.log(`  - ${note}`)
  }

  const passed = results.filter((result) => result.passed).length
  const failed = results.length - passed
  console.log(`\n${passed}/${results.length} passed`)
  if (failed) process.exit(1)
}

main()

