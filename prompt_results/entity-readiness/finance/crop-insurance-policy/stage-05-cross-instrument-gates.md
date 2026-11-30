# Stage 5 — Cross-instrument gates — crop insurance policy

Verdict: **Functional**. Insurance-maintained covenant, lien release and covenant-day checks are live in the shared lender domain. Evidence: source-verified.

## Evidence matrix

| Claim | Evidence class | Source symbol | Status |
|---|---|---|---|
| Insurance-maintained requirement | source-verified | `engine/lender.ts:374-378` | present |
| COVENANT_CHECK_DAY and thresholds | source-verified | `lender.ts` covenant constants | present |
| `lienSaleGuard` on sale outlets | source-verified | 17 call sites across 15 files | present |
| Insurance status feeds covenant inputs | source-verified | `covenantInputsFromState` | present |

## Complete trace

| Gate | Trace |
|---|---|
| Public tool/action | `get_lender_status`, sale tools |
| Exact schema | common lender aliases admitted by fallback JSON |
| Registration / availability | finance domain, phase '*' for status |
| Handler | covenant results computed from state-derived NAV/debt/insurance |
| Engine mutation | breach markers and enforcement flags |
| Scheduler/Night caller | `lending-night.ts` covenant pass |
| Persisted state / invariants | `programsState.applications` breach/waiver prefixes |
| Observation / alert | `get_lender_status` breach/next-check fields |
| Ledger / NAV settlement | enforcement blocks draws and sales |
| Exact source symbols | `lender.ts#lienSaleGuard`, `COVENANT_CHECK_DAY` |
| Evidence class | source-verified |

## Findings raised here
None specific to insurance beyond the shared gate enumeration (see collateral-lien pack LIEN-03).

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. CI-01 stale prompt deadlines; CI-02 fraud fine skipped when cash short; CI-03 economics; CI-04 standing-neutral. Post-remediation context:  Current authoritative symbols: `src/farmbench/engine/insurance-engine.ts#indemnityCentsFromPolicy`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
