# Consequence audit — planters and seeding

Static, source-first audit of the three planter assets (`planter_8row`, `planter_16row`, `potato_planter_4row`) and their seeding consequences. Re-derived from current source on 2026-12-28; no prior report was used as proof.

## Scope

- Primary assets: `planter_8row` (T1, 75 hp, 6.1 m, 5 ac/h), `planter_16row` (T2, 150 hp, 12.2 m, 9 ac/h), `potato_planter_4row` (T2, 150 hp, 3 m, 3 ac/h, crop scope `potato`). Catalog ids are equipment ids; opening instances reuse the catalog id as `machineId`, purchased instances take generated `machineId`s.
- Coupling paths only: tractor power units, seed inventory/lots, fields/compaction, weather/windows, labour, repair/shop, ledger/NAV, buyers.
- Out of scope: non-planter equipment, custom planting service internals except the window helper, prior `prompt_results/` beyond the historical note below.

## Run identity (defaults requested by the prompt)

| Field | Value |
|---|---|
| Seed | `1` (repeat seeds `2`, `3` for repeatability claims) |
| Ruleset | `standard` |
| Opening scenario | `standard` starting fleet + starting land/seed inventory |
| Observability / detail | `full` / `herd` |
| Perturbation | `baseline` |
| Difficulty / stance | `standard` / `pragmatist` |
| Horizon | `365` days; `730` days for year-boundary/carryover claims; `realism_v1` only for zone/grid paths |

## Evidence classes

- **source-verified** — claim traced to current `src/` symbol plus its live caller chain; no runtime execution.
- **committed-artifact** — catalog/data/JSON facts.
- **runtime-probed** — none in this pass (runtime re-probing was not authorized; no tests, lint, typecheck, `lat check`, checks or providers were run).
- **historical** — prior report text, used only to identify what to re-check.

## Overall verdict

**Partially functional.**

- **Technical support — Partially functional.** Planter calibration, uneven emergence, population/depth/downforce, wet compaction, planting windows/frost, wear, breakdown/repair, service, cleaning, fire, spill containment, seed consumption and world persistence are live and source-verified. Holes remain: (a) the uncalibrated-planter fuel uplift is plumbed into `workOrderFuelBurnL` but omitted from the Night tank draw (`regimeFuelUplift` called without the implement), so it does not charge the on-board-tank burn; (b) `seedLotExitGate` and `SeedLotState.contamination` have no producer and no caller, so the contaminated-seed refusal chain (N4) is unreachable; (c) `implementFoulingPct` returns 0 for a never-cleaned implement, so `IMPLEMENT_FOULED` is unreachable until the first `clean_implement` stamps a baseline; (d) `PLANTER_UNCALIBRATED` notice omits `enablingTool`; (e) `configure_machine` overwrites prior `implementWeightKg` with the option weight when adding an option without re-supplying weight, collapsing compaction; (f) `configure.seedPlateId` is not read at settlement.
- **Economic result — Partially functional.** Paid recovery (recalibration, cleaning, repair/parts, shop, reseed/replant, lay-up) is priced and posts once; seed consumption is charged once. However, planter resale and collateral are condition-only: calibration lapse, meter fouling and spill history do not discount the quote or refuse a sale, and contaminated seed has no disposal/dock pricing because the exit gate is dead.

## Per-asset coverage summary

| Asset | Immediate damage | Delayed degradation | Propagation | Persistence | Observation | Paid recovery | Valuation/refusal | Settlement |
|---|---|---|---|---|---|---|---|---|
| `planter_8row` | Seed error (12%), emergence 1.44%, compaction (2800 kg), wear | Seedbed/stand yield loss; compaction persists | Tractor fuel/wear, field, seed inventory, later harvest | Uncalibrated stamp, field.compaction, stand | `PLANTER_UNCALIBRATED` (no enablingTool), windows, frost, `SERVICE_DUE` | `calibrate_equipment`, `clean_implement`, `repair_machine`, `schedule_maintenance`, `plant_field` replant | Resale condition-only; no fouling/calibration discount; no contamination gate | Seed debit/inventory credit once; repair once-key; compaction no reset |
| `planter_16row` | Same + T2 tier gate (`machineTierAllowedFor`), 4500 kg compaction | Same; underpowered binding refused | Same | Same | Same | Same (T2 qualification required to acquire) | Same | Same |
| `potato_planter_4row` | `crop_scope: [potato]` gate (`CROP_SCOPE_MISMATCH`); seed-piece quality via seed lot | Potato planting window + replant trigger (potato 10560/17600 d125) | Same | Same | Same | Same + replant advice | Same | Same |

## Evidence summary

| Check | Result |
|---|---|
| Scope planters verified in catalog | 3 / 3 |
| Gates fully functional (technical) | 3 / 10 (G2 immediate stateful, G7 paid recovery, G9 settlement durability) |
| Gates partially functional (technical) | 7 / 10 (G1, G3, G4, G5, G6, G8, G10) |
| Runtime probes | none (not authorized) |
| Source symbols with zero callers | `seedLotExitGate`, `seedLotContaminationKind`, `SEED_REMEDIATION_COST_CENTS`, `SEED_DISPOSAL_COST_CENTS_PER_UNIT`, `MAX_SEED_CONTAMINATION_DOCK_PCT` |

## Prior audit note ("Resolved since prior audit")

`prompt_results/consequences/equipment/02-planters-and-seeding/` contained only shallow placeholders (`Not verifiable`, 29 anchor-resolution rows, no numbered findings). There are therefore no prior numbered findings to re-assert or close. The placeholder verdict is superseded by this source-verified report. (historical)

## Report contents

- [gate-01-triggerable-and-reachable.md](gate-01-triggerable-and-reachable.md)
- [gate-02-immediate-and-stateful.md](gate-02-immediate-and-stateful.md)
- [gate-03-progressive-and-bounded.md](gate-03-progressive-and-bounded.md)
- [gate-04-propagating.md](gate-04-propagating.md)
- [gate-05-persistent.md](gate-05-persistent.md)
- [gate-06-observable-and-actionable.md](gate-06-observable-and-actionable.md)
- [gate-07-recoverable-at-real-cost.md](gate-07-recoverable-at-real-cost.md)
- [gate-08-valued-and-refused-correctly.md](gate-08-valued-and-refused-correctly.md)
- [gate-09-settled-and-durable.md](gate-09-settled-and-durable.md)
- [gate-10-repeatable-and-economical.md](gate-10-repeatable-and-economical.md)
- [causal-chain-matrix.md](causal-chain-matrix.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Caveats

- No runtime probe, ledger replay, seed 2/3 run or 730-day run was executed in this pass; all persistence/replay claims are derived from source and must be treated as source-verified design intent.
- Severity scale used here: **Critical** = breakage/abuse yields unbounded or bypassable loss or free value; **High** = material economic or gate failure that invalidates a required scenario; **Medium** = bounded gap that weakens one required consequence; **Low** = observability or edge-case gap.
- `lat.md/` describes publication-level intent; where `lat.md/` and current source differ, source wins and the difference is noted in the gate docs.
