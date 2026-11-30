# Stage 7 — Observation and alerts — crop insurance policy

Verdict: **Functional**. Status and the deadline wall disclose policy terms, RMA days, claim state and enabling tools. Evidence: source-verified.

## Evidence matrix

| Claim | Evidence class | Source symbol | Status |
|---|---|---|---|
| `get_insurance_status` exposes terms/deadlines | source-verified | `tools/registry/insurance.ts` | present |
| RMA deadlines emitted with enabling tools | source-verified | `observe-alerts.ts#namedDeadlines:500-530` | present |
| Claim denial notices | source-verified | `insurance-night.ts` notices | present |
| `buildObservation` insurance slice | source-verified | `observe.ts`/`observe-views.ts` | present |

## Complete trace

| Gate | Trace |
|---|---|
| Public tool/action | `get_insurance_status` |
| Exact schema | read-only, phase '*' |
| Registration / availability | insurance domain |
| Handler | reduces persisted policies into status rows |
| Engine mutation | none (read-only) |
| Scheduler/Night caller | alerts built during observation |
| Persisted state / invariants | policies, notices |
| Observation / alert | sales-closing/acreage/premium/dec10 deadlines with enabling tools |
| Ledger / NAV settlement | read-only disclosure |
| Exact source symbols | `get_insurance_status`, `namedDeadlines` |
| Evidence class | source-verified |

## Findings raised here
None.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. CI-01 stale prompt deadlines; CI-02 fraud fine skipped when cash short; CI-03 economics; CI-04 standing-neutral. Post-remediation context:  Current authoritative symbols: `src/farmbench/engine/insurance-engine.ts#indemnityCentsFromPolicy`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
