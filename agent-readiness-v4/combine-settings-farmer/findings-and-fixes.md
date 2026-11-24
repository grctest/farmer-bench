# Findings and fixes — combine-settings farmer (v4)

All findings re-derived from current source; no v1/v2 folder exists for this scenario. **v3 fixed-seed probes were not re-run in v4 (source-verified, runtime not re-probed)**; the tuned-vs-mistuned bushel figures are historical. Status: `FIXED`/`still-open`, with partial noted.

## Ranked summary

| ID | Severity | Status | Finding |
|---|---|---|---|
| N-01 | High | still-open | Wrong header hard-rejects; 18% mismatch loss never settles. |
| N-02 | High | still-open (partial) | Trap seam/stoneLoad improved; downtime/damage still don't reach grain. |
| N-08 | High | still-open (partial) | Published flags verified bidirectionally; seed 1 unprofitable, no tuning band. |
| N-03 | Medium | still-open (partial) | stoneLoad now visible; tune/trap still hidden from machinery status. |
| N-04 | Medium | still-open | Work windows opt-in/advisory. |
| N-05 | Medium | still-open (partial) | Shatter wired at `crop-completion.ts:865`; `shatterLossFactor` dead. |
| N-06 | Low | still-open | Unsettable machine settings; duplicate loss path. |
| N-07 | Low | still-open | `coldStartFailureRisk` unused. |
| N-09 | Info | FIXED | Verified working behaviour from v3, re-confirmed by symbol presence. |

---

## N-08 (High) — still-open (partial): profitability

`docs/reference/scripted-year-baseline.json:18-43` seed 1 −478,835c with `profitable: false`, seeds 2/3 +945,707c/+1,469,650c with `profitable: true`; `scripts/check-reference-year.ts:13,40-55` keeps the 1-cent constant as the flag threshold and fails closed on flag/recompute disagreement. Residual: seed 1 remains unprofitable.  the v3 "tuning swings one lot ~8% but cannot overcome fixed obligations" was a probe result not re-probed; no tuning-specific driver/band exists (`src/farmbench/runner/lifecycle-drivers.ts`).

## N-01 (High) — still-open: mismatch is a rejection, not a loss

`headerMismatchOutcome` (`src/farmbench/engine/harvest.ts`) is still called only on the rejection path at `src/farmbench/tools/registry-work-order-activation.ts:647`; no harvest-completion caller applies the 18% loss/dockage to a lot. **Fix:** stop rejecting on crop mismatch, stamp `headerMismatch: true` in `effectData`, and multiply lot quantity/value by the outcome in `applyHarvestCompletion` (`src/farmbench/engine/crop-completion.ts`), reserving the hard gate for unknown header ids.

## N-02 (High) — still-open (partial): rock lever still inert for grain

**Current evidence:** `rockIngestionOutcome` is called at `src/farmbench/engine/crop-completion.ts:995`, now reading `effectData.rockTrapEngaged ?? harvestMachine?.rockTrap?.engaged` (`:997`) — the trap seam is expressible on the order (`src/farmbench/engine/scheduler/work-orders.ts:136`) and validated (`src/farmbench/engine/state/invariants-foundation.ts:792-793`), and `stoneLoad` is visible in `get_field_status` (`src/farmbench/tools/registry/observability.ts:192`). Residuals: no public tool sets `rockTrapEngaged` (grep in `src/farmbench/tools` found none); `rockOutcome.downtimeDays` is still only written into `harvestReport` (`crop-completion.ts:1172-1173`); damage is still gated on `STONE_SENSITIVE_CROPS` (`:1269`). **Fix:** add a `rockTrapEngaged` argument to `harvest_field` (or a `configure_machine` trap action), apply downtime to machine `readyTick`, and post `damageCostCents` for all crops when a trap is not engaged.

## N-03 (Medium) — still-open (partial): orientation blind spots

`stoneLoad` is now exposed (`observability.ts:192`). Residual: `get_machinery_status` (`src/farmbench/tools/registry/machinery.ts`) still omits `combineSettings`/`rockTrap` (grep-verified), and no harvest-moisture forecast is published. **Fix:** extend the machinery projection with the tune/trap state and a field-moisture estimate.

## N-04 (Medium) — still-open: work windows advisory

No harvest gate consults `assessWorkWindow` in `src/farmbench/engine/crop-completion.ts` (grep-verified); `manage_work_windows` remains an explicit opt-in (`src/farmbench/tools/registry/work-windows.ts`). **Fix:** gate `harvest_field` on `assessWorkWindow(...).harvest.status` or document the seam as advisory.

## N-05 (Medium) — still-open (partial): calibrated shatter

`soybeanShatterBushelsPerAcre` now has a live caller at `src/farmbench/engine/crop-completion.ts:865` (partial fix). `shatterLossFactor` (`timing-curves.ts`) still has no production caller (source-verified). **Fix:** route the remaining shatter path through the published helper or delete the dead helper.

## N-06/07 (Low) — still-open

No setter tool for machine-level `combineSettings`; `machinery-system.ts#applyCombineLoss` duplicate path remains (source-verified). `coldStartFailureRisk` (`src/farmbench/engine/machinery.ts`) still has no production caller; the effect remains via `COLD_START_UPSET_PCT`.

## N-09 (Info) — FIXED (verified working)

Settings reach settlement, calibration/planting/harvest bind and settle, moisture loss and operator skill are live, and `harvestReport` carries loss fields — re-confirmed by presence of the cited symbols in current source (not re-probed).

## v3 findings closed by applied fixes

Partial N-02/N-03/N-05 (seam/visibility/shatter wiring) plus a new `StorageObservation` in `buildObservation` (`observe.ts:284-308`). N-08 remains still-open (partial: seed 1 unprofitable, no band). Retained as still-open: N-01, N-02/N-03/N-05 residuals, N-04, N-06, N-07, N-08.
