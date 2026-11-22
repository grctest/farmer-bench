# Stage 6 — NAV haircut

Does structure damage actually lower asset value and NAV, or is it cosmetic? **Cosmetic.** NAV prices structures solely by `resaleValueCents`; `condition` is never read, so neither the 0.5 forced-liquidation haircut nor the holding mark reacts to fire damage, storm damage, or monthly wear.

## What works

- Scoring has a real dual-basis NAV fold with a published, versioned haircut table: `scoreFarmRun` (`src/farmbench/engine/scoring.ts:436-471`) always returns holding and forced bases; `FORCED_LIQUIDATION_HAIRCUTS.structures = 0.5` (`:342-357`) is applied to the structures bucket in `assembleNav` (`:247-306`); `SCORING_POLICY_HASH` versions the policy (`:391-396`). `reconcileNavBreakdown` / `assertNavBreakdownReconciles` (`:520-549`) and `navAssetTotalCents` (`:482-500`) keep the bucket auditable. [[lat.md/scoring#NAV and outcomes]]
- The structures bucket is a first-class NAV line (`NavBreakdown.structures`, `:37`) and is carried through to detailed NAV and terminal settlement (`:869-917,759-815`).
- `collectRawSums` (`:174-239`) folds machinery (`:187-190`) and structures (`:191-194`) symmetrically — which makes the asymmetry below especially easy to miss.

## What is broken or missing for an AI agent

- **F-03 — `StructureState.condition` is never read by scoring.** `collectRawSums` computes `structures = state.structures.reduce((total, structure) => total + structure.resaleValueCents, 0)` (`scoring.ts:191-194`). There is no `condition` term, no condition-weighted resale, and no damage write-down anywhere in the file. Compare `automationCapitalCents` (`:129-139`), which *does* multiply `profile.capitalCents * conditionPct / 100` — the pattern exists for automation assets but was never applied to structures.
- Consequently the forced-liquidation 0.5 haircut is applied to an **undamaged book value**: a structure at condition 0 contributes the same terminal NAV as one at 100. `terminalSettlementPayout` (`:759-815`) inherits the same blind spot.
- All three writers of `condition` are therefore economically inert for NAV: the fire hit in `createEventSystem` (`src/farmbench/engine/events.ts:186-226`), the fixed `−0.5 per 30 days` wear in `structuresWearNight` (`src/farmbench/engine/finance/household-night.ts:13-29`), and `repair_structure` (`src/farmbench/tools/registry/machinery-repair.ts:280-355`). Fire does debit cash via a repair posting (`events.ts:148-170`), so a fire has *some* cash effect — but the structure's value loss is not represented, and repair cannot recover it.
- **Uncalibrated wear.** `structuresWearNight` is a fixed monthly decrement described as "wear from weather and use" (`household-night.ts:12-28`) with no link to actual weather, hail intensity, or events. It is a placeholder mechanic, not a calibrated storm process. [[lat.md/weather#Field weather]]
- The persona cannot even observe the haircut it is trying to manage: `get_enterprise_status` omits `state.structures` (`src/farmbench/tools/registry/diversification.ts:213-236`) and no read tool exposes structure condition (stage 1).

## How to fix

1. Condition-weight the structures bucket in `collectRawSums` (`scoring.ts:191-194`): `total + Math.round(structure.resaleValueCents * clamp(structure.condition,0,100)/100)`, mirroring `automationCapitalCents` (`:129-139`). Then both the holding mark and the 0.5 forced haircut respond to damage, and `repair_structure` has a real NAV payoff.
2. Add an explicit `structureDamageWriteDownCents` line to `NavBreakdown` (`:32-56`) or a reconciliation field so a damaged structure's reduction is auditable rather than folded invisibly into one bucket; update `navAssetTotalCents`/`reconcileNavBreakdown` (`:482-549`) accordingly. Note this changes comparability — bump `SCORING_POLICY_VERSION` (`:381`) and regenerate goldens/reference baselines per the README golden-update rule.
3. Replace the fixed `−0.5/30d` decrement (`household-night.ts:19-27`) with condition loss driven by registered weather events and calibrated severity (F-01/F-02), keeping a small use-wear floor.
4. Add a seeded counterfactual test: same opening state, one arm with a structure at condition 0, assert lower terminal NAV and that `repair_structure` restores the difference minus its cash cost.

## Evidence

Source-verified: `scoring.ts:32-56,129-139,174-239,247-306,342-396,436-471,482-549,759-815,869-917`; `storage-state.ts:9-24`; `events.ts:148-170,186-226`; `household-night.ts:12-29`; `machinery-repair.ts:280-355`; `diversification.ts:213-236`. Runtime probe unavailable (environment EIO), see folder README.
