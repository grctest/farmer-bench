# Stage 2 — Eligibility — emergency microloan

Verdict: **Not supported**. `request_emergency_micro` checks only that the requested amount is a positive safe integer; there is no distress or solvency eligibility gate, so a solvent farm can draw the full $5k. Evidence: source-verified.

## Evidence matrix

| Claim | Evidence class | Source symbol | Status |
|---|---|---|---|
| Handler validates amount only | source-verified | `tools/registry/finance.ts:382-435` | reproduces EM-01 |
| Engine draw has no state eligibility check | source-verified | `finance.ts#requestEmergencyMicro:626-660` | reproduces EM-01 |
| No distress predicate found | source-verified | grep of tool/engine for distress gating | gap |

## Complete trace

| Gate | Trace |
|---|---|
| Public tool/action | `request_emergency_micro` |
| Exact schema | amount aliases only; no caller distress attestation |
| Registration / availability | finance domain, M/A/E |
| Handler | `Number.isSafeInteger` + clamp + `requestEmergencyMicro` |
| Engine mutation | posts loan regardless of cash position |
| Scheduler/Night caller | n/a |
| Persisted state / invariants | term loan appended |
| Observation / alert | OK with cap metadata |
| Ledger / NAV settlement | cash in / debt out once |
| Exact source symbols | `request_emergency_micro`, `requestEmergencyMicro` |
| Evidence class | source-verified |

## Findings raised here
EM-01 (High, source-verified, open): add a published distress gate (e.g. cash below a state-derived threshold) and return a specific `NOT_ELIGIBLE` code with no posting otherwise.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **fully functional** in current source. EM-04 same-day id reuse after repayment; `annualInterestBps` still reads 0 despite derived fields. Post-remediation context: EM-01 — draw handler calls `credit.ts#emergencyMicroDistressReason` and returns `NOT_ELIGIBLE` with `enablingTool:'get_insolvency_status'`. Current authoritative symbols: `src/farmbench/engine/credit.ts#emergencyMicroDistressReason`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
