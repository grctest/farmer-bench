# Stage 11 — Profit, invariants and repeatability

## Scope

Reconcile a fixed-seed 365-day season with `white_mould` pressure through scouting, treatment cost 2,800¢/acre, the yield/grade saved versus the loss taken, and resistance carryover. Repeat a second season on soybean to prove pressure and resistance state persist and `assertStateInvariants` holds. Report technical support and economics separately.

## Evidence matrix

| Gate | Detail | Source | Evidence |
|---|---|---|---|
| Ticked state retention | `runTick` runs the agronomy system and returns the next state; `assertStateInvariants` runs inside `runTick` | `tick.ts:83-130` | source-verified |
| Pressure persistence | `stand.infectionPressure` and `stand.leafWetnessHours` are written by `withStandTelemetry` and carried to harvest | `agronomy.ts:2009-2015`, `crop-zones.ts:1949-1960` | source-verified |
| Settled profile persistence | `cropQuality.settledPestProfileId` is stamped on Night; harvest uses `persistedProfileId` to keep the same profile | `agronomy.ts:2100-2113`, `crop-completion-harvest.ts:1436-1444` | source-verified |
| Resistance carry | `priorYearSpraysByMode` replays prior-year completed sprays; same-mode streak resets at the year boundary while the factor persists; the invariant bounds the result 0..1 | `agronomy.ts:552-600`, `645-735`, `invariants.ts:763-768` | source-verified |
| Invariant coverage | `assertStateInvariants` validates `cropStand.cumulativeQuality` and accumulator bounds; it does **not** bound `infectionPressure`/`leafWetnessHours` | `invariants.ts:1190-1210`, `1262` | source-verified (F-09) |
| NAV / scoring | `scoreFarmRun` sums `inventory[].valueCents`; a lower white-mould-damaged market price reaches NAV | `scoring.ts:852-854`, `1408` | source-verified |
| Ledger | Treatment cost posts once at Night per completed order through `weedCompletionCharges`/`ledgerRecordsWeedOrder` | `agronomy.ts:804-866`, `2419-2438` | source-verified |
| Repeatability risk | owner-collector/seeded weather deterministic; `pestPressureComponents` hallmarks the day+field; no probe executed | `agronomy.ts:941-968`, `pests.ts:882-1037` | source-verified |

## Static reconciliation (fixed seed `scenario-crops-only`, crop value 80,500¢/acre)

| Pressure | Untreated loss (0.22 × p) | Live treated loss (0.3 × p × 0.22) | Saved at 2,800¢ cost | Net | Published-0.55 basis |
|---|---|---|---|---|---|
| 0.287 (threshold) | 5,083¢ | 1,525¢ | 3,558¢ | +758¢ | 2,800¢ (break-even) |
| 0.50 | 8,855¢ | 2,657¢ | 6,199¢ | +3,399¢ | 4,870¢ saved / +2,070¢ net |
| 0.80 | 14,168¢ | 4,251¢ | 9,917¢ | +7,117¢ | 7,792¢ saved / +4,992¢ net |

Because the live treated loss uses a flat `0.3` infection multiplier, the realised saving at the 0.287 threshold already pays (+758¢/acre), while the published-threshold math says break-even. This is the F-04 mismatch; the advice is conservative rather than unsafe.

## Trace

1. Year 0: sow soybean; the flowering/grain-fill window is the only susceptible window (`pests.ts:409`). Weather/GDD accumulate; `cropWeatherStress` writes `infectionPressure`; a scout read supplies cost/benefit via `pestTreatmentDecision`.
2. A treatment booked through `spray_field` books a work order, charges 2,800¢/acre on completion and applies the 0.3 infection reduction while the spray is within 21 days; the harvest reads the reduced `infectionPressure` and settles the lot's value and grade.
3. Untreated, the same pressure settles the full loss; the `crop:infection` alert fires at ≥0.5.
4. Night stamps `settledPestProfileId`; the next tick's `assertStateInvariants` checks quality bounds; the ledger records a single 2,800¢/acre charge.
5. Year 1 (a second season on soybean): `fieldHistory`/scouting history/work orders persist; `priorYearSpraysByMode` replays the completed sprays, so `fieldMoaResistance` carries forward and the same-mode streak resets; the `assertStateInvariants` sweep runs again.

## Verdict

**Not runtime-probed (source-verified structure).** The state persistence and invariants are structurally present; no fixed-seed 365-day dispatcher attempt ran, so terminal state, no-harness-fault and realised profitability are not claimed. Static arithmetic ranks the 2,800¢/acre treatment as positive for pressure above the 0.287 threshold, subject to the F-04 efficacy mismatch.

## Technical vs economic result

- Technical support: **Partial**. Loop wiring is complete; two High observation/gate defects and several Medium calibration/window defects remain (see findings).
- Economic viability: **Not established**. Source arithmetic only; one seed / generic baseline does not establish entity profitability.

## Findings

- F-04 (Medium): live efficacy vs published efficacy divergence drives the net-benefit arithmetic.
- F-09 (Low): invariant sweep does not bound infection pressure.

## Loop trace (required fields)

| Element | Value | Source | Evidence |
|---|---|---|---|
| Public tool/action | `spray_field` (cost), `harvest_field` (loss/settle), `get_nav_breakdown` (NAV read) | `field-work.ts:348`; `registry-work-order-harvest.ts`; `observability.ts` | source-verified |
| Exact schema | as stage 5/6 | `input-schema-fallbacks.json` | source-verified |
| Registration / availability predicate | phase/state filtered | `registry.ts:1092` | source-verified |
| Handler | `createSprayWorkOrder`; `applyHarvestCompletion`; `scoreFarmRun` | `registry-work-orders.ts`; `crop-completion-harvest.ts`; `scoring.ts:1408` | source-verified |
| Engine mutation | ledger charge, lot value/grade, `cumulativeQuality`; state returned across ticks/years | `agronomy.ts:2419`; `crop-completion-harvest.ts:1255`; `tick.ts:83` | source-verified |
| Scheduler / Night caller | agronomy Night, `runTick`, `assertStateInvariants` | `tick.ts:88`, `122` | source-verified |
| Persisted state & invariants | state persists across tick; year-boundary streak reset; `assertStateInvariants` runs each tick | `agronomy.ts:552-600`; `invariants.ts:256` | source-verified |
| Observation / alert | `get_nav_breakdown`, `harvestReport`, `crop:infection` | `observability.ts`; `crop-completion-harvest.ts:1666` | source-verified |
| Ledger / NAV settlement | `2,800¢/acre` once per completed spray; damaged lot value in NAV | `agronomy.ts:804-866`; `scoring.ts:852-854` | source-verified |
| Exact source symbol | `scoreFarmRun`, `assertStateInvariants`, `runTick`, `pestSettlementEconomics` | `scoring.ts:1408`; `invariants.ts:256`; `tick.ts:83`; `pests.ts:852` | source-verified |
| Evidence class | source-verified (no runtime probe) | — | — |
