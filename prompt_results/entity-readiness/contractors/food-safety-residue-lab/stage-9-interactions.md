# Stage 9: Interaction with fields, herds, machines and staff

Re-audited against current `src/` (re-run 3). Persona: seed 1 (source reasoning only), ruleset `standard`, 365-day / 1,460-tick horizon. Evidence: source-verified; no runtime probe.

## Complete trace

| Element | Current source state |
|---|---|
| Public tool / action | `run_residue_test`, sale tools, `get_food_safety_status`. |
| Exported schema | Lot/herd ids and product id only; no labour or machine arguments. |
| Registration / availability | Lab tools independent of work-order or capacity tools. |
| Handler / dispatcher | `runResidueTest` reads livestock treatment state and lot lineage; no crew/machinery dependency. |
| Engine mutation | Lot result and fine marker; treating an animal updates withdrawal state via herd treatment helpers. |
| Scheduler / Night caller | `tick.ts#runTick` advances withdrawal clocks; sale gates read persisted lot state. |
| Persisted state / invariants | Livestock treatment records, lot lineage and residue result; invariant hub validates. |
| Observation / alert | `observability.ts:1445` and `get_food_safety_status` publish withdrawal and block status. |
| Ledger / NAV settlement | Fee/fine post regardless of work orders; no labour charge. |
| Exact source symbols | `food-safety.ts#matchingWithdrawalActive#herdWithdrawalActive`; `registry-livestock-sales.ts#sellLivestock`. |

## Stage-specific reality

Residue testing touches herd treatment, milk/meat/honey lots and sale channels only — no work orders, machine capacity or labour gate. Treating an animal updates the withdrawal clock that the test reads. Every sale outlet (`markets.ts`, `market-channels.ts`, `registry-livestock-sales.ts`, `registry-apiary-harvest.ts`) sees the same residue and lineage status. No hidden labour dependency exists.

## Evidence matrix

| Claim | Source symbol / citation | Evidence class | Gate result |
|---|---|---|---|
| No hidden labour/machine gate | lab tool imports (:3-21) contain no labour/machine dependency | source-verified | full |
| Treatment updates withdrawal clock | `food-safety.ts#herdWithdrawalActive:54`, `observability.ts:1445` | source-verified | full |
| All outlets see same status | four sale-gate callers cited above | source-verified | full |

## Gate assessment

| Exposed | Reachable | Executed | Effective | Observable | Settled | Repeatable |
|---|---|---|---|---|---|---|
| full | full | full | full | full | full | full |

## Findings

- None.

## Stage verdict

Interfaces are limited to the intended herd/lot/sale surfaces; no hidden dependencies found.

Legend: **source-verified** = direct read of current `src/`; **runtime-probed** = none.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. No High or Critical finding remains open; only Low drift. Post-remediation context: H-1 — `runResidueTest` uses `food-safety.ts#matchingWithdrawalActive` and `#residueTestOutcome`, persisting a fine. Current authoritative symbols: `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE`, `src/farmbench/engine/food-safety.ts#matchingWithdrawalActive`, `src/farmbench/engine/food-safety.ts#residueTestOutcome`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
