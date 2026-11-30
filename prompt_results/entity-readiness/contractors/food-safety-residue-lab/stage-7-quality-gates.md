# Stage 7: Service quality and gates

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `run_residue_test`, sale tools, `get_food_safety_status`. |
| Exported schema | `testKind` selects antibiotic-screen or foreign-matter; no caller result key admitted. |
| Registration / availability | Registered once; gates wired at every outlet. |
| Handler / dispatcher | `residueTestOutcome` reads seed, product, lot, clock, `withdrawalActive` and `traceabilityComplete(lot)` (:128-135). |
| Engine mutation | `food-safety.ts#traceabilityComplete:310`, `#apiarySaleBlocked:517`, `#residueSaleEligibility:462`. |
| Scheduler / Night caller | Sale validation at `markets.ts:747`, `market-channels.ts:731`, `registry-livestock-sales.ts:600`, `registry-apiary-harvest.ts:40`. |
| Persisted state / invariants | Lot result, lineage fields, apiary colony flags; invariant hub validates. |
| Observation / alert | `get_food_safety_status:454-480` discloses traceability and apiary block. |
| Ledger / NAV settlement | Only gated sales post receivables. |
| Exact source symbols | `food-safety.ts#traceabilityComplete#apiarySaleBlocked#herdWithdrawalActive`; `w3-read-tools.ts#get_food_safety_status`. |

## Stage-specific reality

`apiarySaleBlocked` fires for honey with an unresolved residue issue and is consumed by the honey harvest tool and the market outlets, so the gate turns on real colony/withdrawal state rather than a notice. Withdrawal is honoured and lineage is checked on every sale. All four rejection paths (withdrawal, positive screen, missing lineage, apiary block) have specific codes and `get_food_safety_status` as the enabling tool.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| Outcome reads real treatment/lineage state | `food-safety-residue-lab.ts:128-135` | source-verified | full |
| Apiary block is a live gate | `food-safety.ts#apiarySaleBlocked:517`; `registry-apiary-harvest.ts:40`; `markets.ts:747` | source-verified | full |
| Lineage checked at every sale | `registry-livestock-sales.ts:600` | source-verified | full |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | full | full | full | full |

## Findings

- None.

## Stage verdict

All residue-lab gates turn on persisted state and are enforced at every outlet.

Legend: **source-verified** = direct read of current `src/`; **runtime-probed** = none.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. No High or Critical finding remains open; only Low drift. Post-remediation context: H-1 — `runResidueTest` uses `food-safety.ts#matchingWithdrawalActive` and `#residueTestOutcome`, persisting a fine. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/food-safety.ts#matchingWithdrawalActive`, `src/farmbench/engine/food-safety.ts#residueTestOutcome`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
