# Stage 13 — Profit, invariants and repeatability

Result: **not verifiable** from a source-only audit. Evidence class:
`source-verified` for the plumbing; **no runtime probe** and no fixed-seed
barley economics lane.

The catalog's 95 bu/ac × 450¢/bu (~$427/ac gross) is a stale illustration and
is not treated as realised revenue or a profitability claim.

## Gate assessment

| Gate | Result | Basis |
|---|---|---|
| Exposed | pass | `get_nav_breakdown`, `get_balance_sheet`, `get_cash_flow_statement`, `get_observation`, `get_harvest_log`. |
| Reachable | pass | Reads are phase `'*'`; no prerequisite. |
| Executed | pass (static) | `runTick` drives agronomy → scheduler → market → finance Night systems. |
| Effective | pass (static) | Ledger postings change cash/inventory/receivables/NAV. |
| Observable | pass | Observation basis labels advisory vs persisted settlement inputs. |
| Settled / durable | pass (static) | `assertStateInvariants`, `assertLedgerBalanced`, snapshots, year rollover. |
| Repeatable / economical | **not verifiable** | No fixed-seed 365-day barley run executed; guard paths analysed statically only; no dispatcher probe authorised. |

## Complete trace

| Layer | Exact source symbol / behavior | Behavior | Evidence |
|---|---|---|---|
| Tick order | `src/farmbench/engine/tick.ts#runTick`, `systems.ts#createStandardSystems` | Agronomy (soil/GDD/stand/work orders) → scheduler → market Night → finance Night. | source-verified |
| Observation | `observe.ts#buildObservation`, `observe-views.ts#harvestExplainView`, `observe-alerts.ts#fieldDecisionProjection` | Field/lot/alerts/deadlines/opportunities disclosed with basis. | source-verified |
| Ledger | `ledger.ts#postLedgerEntry`, `#accountBalanceCents`, `#assertLedgerBalanced` | Balanced double-entry; seed/fertilizer/fuel/drying/freight/insurance/custom work and graded sale all post here. | source-verified |
| Scoring | `scoring.ts#scoreFarmRun`, `#bankruptcyReason`, `#terminalSettlementPayout` | NAV includes inventory lots, receivables and liabilities; holding and forced-liquidation marks. | source-verified |
| Invariants | `state/invariants.ts#assertStateInvariants`, `assertHarvestSummaryState`, `assertDryingBatchState`, `assertLedgerBalanced` | Lot ids, quantities, ledger and harvest summaries validated each tick. | source-verified |
| Rotation memory | `field-history.ts#rotationAcceptance`, `crop-quality.ts#rotationPathogenPressure`, `#refinedRotationQualityFactor` | A second season on the same field re-derives Fusarium host pressure and legume credit. | source-verified |
| Stubble / straw / mulch | `crop-completion.ts:996–1019`, `crop-completion-harvest.ts:1619–1629`, `yield.ts#MULCH_BONUS_LEG` | Residue and bonus persist across the year boundary. | source-verified |
| Guard paths (static) | late plant → `FINAL_PLANTING_VOID_FACTOR`; protein overshoot → `maltingBarleyQuality`; wet harvest → severe gate/shrink; hot bin → `siloHeatingRisk` | All fail safely in source; not runtime-probed. | source-verified |

## Evidence matrix

| Claim | Source symbol | Class | Verdict |
|---|---|---|---|
| Barley lot, protein-derived grade, receivable and NAV survive the next tick/year | `tick.ts#runTick`, `ledger.ts#postLedgerEntry`, `scoring.ts#scoreFarmRun`, `invariants.ts#assertStateInvariants` | source-verified (structural) | pass statically; not runtime-probed |
| Second season proves rotation/Fusarium memory, stubble/straw and mulch durability | `field-history.ts`, `crop-quality.ts#rotationPathogenPressure`, `crop-completion.ts` | source-verified | pass statically; not runtime-probed |
| Guard paths fail safely | `timing-curves.ts`, `crop-quality.ts`, `drying.ts`, `storage-logistics.ts` | source-verified | pass statically |
| Technical support conclusion | — | source-verified | partially functional (BAR-H1/H2/H3) |
| Economic viability conclusion | — | not re-probed | not verifiable — no fixed-seed barley lens |

## Findings

- **BAR-M2 (Medium)** — no fixed-seed barley economics lane; economic
  viability and the three High defects' cash impact are not demonstrated by a
  run. No dispatcher probe was performed (no operator authorization), so
  runtime behavior is explicitly **not re-probed**.
