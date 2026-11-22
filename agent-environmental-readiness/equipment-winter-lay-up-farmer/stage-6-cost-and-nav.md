# Stage 6 — Cost and NAV

Lay-up cost is genuinely settled to the ledger in `realism_v1`, so NAV moves — but only downward. There is no damage-avoided credit, no reconciliation, and no way to balance cost against preservation, because preservation does not exist. [[lat.md/machinery-labor#Machinery, labor, and stores#Inputs and upkeep]] [[lat.md/scoring#NAV and outcomes]]

## What works

- The $85 charge is a real double-entry posting: `applyEffects` debits account `repairs` and credits `cash` for `MACHINE_LAY_UP_COST_CENTS` (`src/farmbench/engine/machinery-system.ts:820-837`). Cash is recomputed from the ledger by `applyEffects`, so this is settlement rather than a cosmetic `finance.cashCents` edit.
- Scheduled maintenance settles the same way (`:929-945`), showing the machinery system consistently posts repairs/cash pairs; `runScheduledMaintenance` also defers work when cash is insufficient (`:898-921`) — a level of solvency checking lay-up lacks.
- Scoring is deterministic and dual-basis: `src/farmbench/engine/scoring.ts#scoreFarmRun` returns holding and forced-liquidation NAV, and `buildObservation` exposes a NAV snapshot (`src/farmbench/engine/observe.ts:1240-1245`). [[lat.md/scoring#NAV and outcomes]]
- The ledger posting appears in the day-posting view (`observe.ts:1040-1057`) with its memo `Winter lay-up <machineId>`, so an agent can audit the debit after the fact.

## What is broken or missing for an AI agent

- **Pure expense, zero upside (F-02/F-08).** Because `laidUp` is never read (stage 4), the $85 reduces cash and NAV without avoiding any loss. A laid-up fleet is strictly poorer than an unlaid-up fleet in `realism_v1`; in `standard` neither is charged and neither is protected.
- **No reconciliation or counterfactual.** No field records `coldDamageAvoidedCents`, no spring comparison exists, and no tool returns a cost/benefit view. The notice text quotes only the 8500-cent cost (`machinery-system.ts:858-861`).
- **Uncalibrated flat cost.** `MACHINE_LAY_UP_COST_CENTS = 8_500` (`:785`) ignores implement size, condition, and exposure; it is not compared with `repairQuoteCents` or `fullConditionValueCents`, so it cannot be defended as economically rational.
- **No solvency guard.** Unlike maintenance (`:898-921`), `applyMachineLayUp` posts the full debit even when cash is negative; repeated charges in `realism_v1` can deepen a cash hole with no offsetting benefit.
- **Multi-year accounting bug.** `laidUp` is never reset, so the cost is charged once per machine ever, not once per winter. A two-year run understates lay-up expense.
- **No profitability floor.** `docs/reference/scripted-year-baseline.json` shows all three seeds unprofitable; [[lat.md/validity-evidence#Baselines]] says `scripts/check-reference-year.ts` verifies hashes/outcomes but does not enforce a floor because the shipped economics do not clear one.

## How to fix

- Make lay-up economically meaningful before tuning its price: add a bounded cold-damage debit to unstored machines (stage 4), then expose `layUpCostCents`, `coldDamageAvoidedCents`, and `netLayUpBenefitCents` in `get_machinery_status` and `buildObservation`.
- Re-price the cost from machine class/condition using existing `fullConditionValueCents` / `repairQuoteCents` foundations (`src/farmbench/engine/machinery.ts`), and add a cash-solvency branch mirroring `runScheduledMaintenance` (`:898-921`).
- Reset the seam at year rollover and add a two-year assertion that the debit repeats.
- Add a seeded lay-up-vs-control property test on terminal NAV, then feed a published profitability floor into `scripts/check-reference-year.ts` and the V-gates. [[lat.md/validity#Calibration and performance]]

## Evidence

Source-verified: `src/farmbench/engine/machinery-system.ts:785,820-837,858-861,898-921,929-945`; `src/farmbench/engine/observe.ts:1040-1057,1240-1245`; `src/farmbench/engine/scoring.ts#scoreFarmRun`; `docs/reference/scripted-year-baseline.json`; [[lat.md/validity-evidence#Baselines]]. Runtime probe unavailable (environment EIO / no `bun`), see folder README.
