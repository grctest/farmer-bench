# Findings and fixes

Setup: seed 42, current ruleset, "standard diversified farm", 365 days, runtime not re-probed.

## GRH-01 (High) — Protected-cultivation margin unproven
- Evidence class: source-verified absence / historical.
- File/symbol: `src/farmbench/engine/protected-cultivation.ts#buildProtectedStructure`, `src/farmbench/engine/greenhouse-climate.ts#advanceGreenhouseNight`, `src/farmbench/engine/scoring.ts#scoreFarmRun`.
- Why: Structure capital, postharvest line capital and nightly energy are real debits (`greenhouse-climate.ts:454-462`, `:486-491`), but no committed fixed-seed 365-day run proves a greenhouse cycle repays them.
- Exact fix: Commit a seed-42 protected-cultivation fixture (one structure, one line, two crop cycles) and assert NAV after energy/capital is higher than the no-structure baseline; publish it in `lat.md/agent-readiness.md`.
- Positive regression: two crop/postharvest cycles repay structure + line capital and end with higher NAV.
- Negative regression: a structure with no harvest ends with lower NAV than not building it.
- Re-verified: the three cited symbols exist; the Night energy debits are at `greenhouse-climate.ts:454-462` and `:486-491` (source-verified). Needs-runtime: no fixed-seed protected-cultivation fixture exists, so the margin stays unproven. Precision: `chargeGreenhouseEnergy` skips the charge entirely when cash is short (`greenhouse-climate.ts:316-317`), so the energy debit is conditional (see NEW-01).

## GRH-L1 (Low) — Dead aggregated-energy guard in the greenhouse Night pass
- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/greenhouse-climate.ts#advanceGreenhouseNight` (`:477-493`).
- Why: `aggregatedEnergyPostedThisNight` searches for a posting memo `'Protected-structure energy'`, but that memo is only produced later in the same function (`:489`); per-field climate energy uses `Greenhouse energy: <fieldId>` (`:457`). The guard therefore never observes a prior posting and is effectively dead. The `climateFieldIds` skip prevents an actual double charge, so this is localized drift, not a money bug.
- Exact fix: Either remove the guard and rely on `climateFieldIds`, or check for `Greenhouse energy: ${structure.fieldId}` if the intent is to suppress structure energy when climate already billed that field.
- Positive regression: a structure whose field has climate is charged exactly once per night.
- Negative regression: a structure with no climate is still charged once (`PROTECTED_STRUCTURES[kind].energyCentsPerNight`).
- Re-verified: `greenhouse-climate.ts:477-493` (source-verified). The guard compares `posting.memo === 'Protected-structure energy'` against memos written as `Protected-structure energy: <id>` (`:489`) and `Greenhouse energy: <fieldId>` (`:457`), and it inspects the pre-loop `state.ledger` rather than `next.ledger`, so it can never observe a posting from this pass.

## GRH-L2 (Low) — Scout cooldown returns a bare `PREREQUISITE`
- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/greenhouse-climate.ts#scoutGreenhouse` (`:539-541`).
- Why: A scout within 3 days returns `{ ok:false, code:'PREREQUISITE' }` with no enabling hint or remaining-days data, unlike other rejections that name the enabling tool.
- Exact fix: Return `{ code:'PREREQUISITE', data:{ daysUntilScout: 3 - sinceScout, enablingTool: 'manage_greenhouse action=status' } }`.
- Positive regression: scouting after the cooldown succeeds.
- Negative regression: scouting twice in 3 days returns the remaining-days hint and mutates nothing.
- Re-verified: `greenhouse-climate.ts:539-541` returns the bare `{ ok: false, code: 'PREREQUISITE' }` with no `data` (source-verified).

## New findings (enhancement pass)

## NEW-01 (Low) - Nightly greenhouse energy is silently forgiven when cash is short

- Evidence class: source-verified.
- File/symbol: `src/farmbench/engine/greenhouse-climate.ts#chargeGreenhouseEnergy` (`:310-330`, early return at `:317`).
- Why: when `state.finance.cashCents < energyCents` the helper returns the state unchanged: no ledger posting, no payable and no notice. Climate, structure and scouting energy are therefore free whenever the farm keeps cash low, which undercuts the "nightly energy is a real debit" premise of GRH-01 and matches the confirmed cash-capped-charge pattern (synthesis 03, item 2).
- Exact fix: post the unpaid remainder to `accounts_payable` through a shared `payOrAccrue`-style helper, or emit an explicit unpaid-energy obligation/notice; never drop the charge.
- Positive regression: zero cash plus a 200c night charge leaves cash at 0 and a 200c payable.
- Negative regression: with cash available, the utilities/cash posting is unchanged and no payable is created.

## Enhancement pass summary

| ID | Original | Disposition | Fix assessment | Current evidence |
|---|---|---|---|---|
| GRH-01 | High | Confirmed (needs-runtime) | Valid (needs a committed fixture) | `greenhouse-climate.ts:454-462,486-491`; no fixed-seed margin fixture |
| GRH-L1 | Low | Confirmed | Valid as written | `greenhouse-climate.ts:477-493` (memo mismatch at `:457,:489`) |
| GRH-L2 | Low | Confirmed | Valid as written | `greenhouse-climate.ts:539-541` |
| NEW-01 | - | New (Low) | - | `greenhouse-climate.ts:316-317` |

- Counts: confirmed 3, corrected 0, invalidated 0, superseded 0, new 1.
- Tally after enhancement: Critical 0, High 1, Medium 0, Low 3.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-HEAT-SPLIT` - Dome arming (5 hot days) decoupled from per-crop flowering heat-kill. Source: `engine/events.ts; engine/agronomy.ts; engine/calibrated-weather.ts`. Test: `tests/unit/engine/enh-heat-thresholds.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
