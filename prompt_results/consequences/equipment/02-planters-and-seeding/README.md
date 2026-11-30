# Consequence audit — planters and seeding (fresh source-only analysis)

## Scope

Three catalog assets: `planter_8row` (plant, tractor mount, 75 hp, 6.1 m, 5 ac/h), `planter_16row` (plant, tractor mount, 150 hp, 12.2 m, 9 ac/h), `potato_planter_4row` (plant, tractor mount, 150 hp, 3 m, 3 ac/h, potato scope). Opening `machineId` and `equipmentId` both equal catalog ids; purchased units get generated `machineId`. Seed, tractor, field, labor and finance systems are coupling paths only.

## Overall verdict: Partially functional

Prior-audit contamination, fire/spill and cleaning gaps now verify as wired (persisted `SeedLotState.contamination` with `SeedLotContaminationKind` plus `seedLotExitGate`; Night fire/spill seams; `implementFoulingPct` refusal plus paid cleanout). Two narrow gaps remain: potato seed-piece bruising/rot specificity and option-cost surfacing for precision metering.

## Technical result: Partially functional

Calibration-driven seed error (`planterSeedErrorPct`, `UNCALIBRATED_SEED_ERROR_PCT`), emergence penalty, fuel uplifts, planting windows/frost/crusting/replant economics, attachment gating, fouling refusal, repair, lay-up and once-only settlement all trace to live symbols with callers. Seed-piece quality for the potato planter has no bruise-specific dockage symbol (Medium); precision-meter option economics rely on generic factory-option handling (Low).

## Economic result: Not verifiable

Source-only audit. No runtime probe was run and no tests/lint/typecheck/`lat check`/providers were executed. Yield, replant and resale dollar outcomes require a probed run and are not claimed.

## Run identity

Seeds 1/2/3, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`. Horizon 365 days; 730 days for year-boundary claims; `realism_v1` noted only for zone/grid-specific paths. Runtime NOT re-probed; no authorized probe requested or run.

## Evidence classes used

- **source-verified**: symbol read in current source with a live caller traced in this pass.
- **committed-artifact**: file/symbol present in the snapshot but caller chain not fully re-traced here.
- **historical**: prior `prompt_results/` content, used only as a lead, never as proof.
- **runtime-probed**: not used; no probing occurred.

## Gate summary

| Gate | Verdict | Evidence class |
|---|---|---|
| 1. Triggerable and reachable | Holds | source-verified |
| 2. Immediate and stateful | Holds | source-verified |
| 3. Progressive and bounded | Holds | source-verified |
| 4. Propagating | Holds | source-verified |
| 5. Persistent | Holds | source-verified |
| 6. Observable and actionable | Holds | source-verified |
| 7. Recoverable at real cost | Partially holds (F-P7 seed-piece specificity) | source-verified |
| 8. Valued and refused correctly | Holds | source-verified |
| 9. Settled and durable | Holds | source-verified |
| 10. Repeatable and economical | Partially holds (technical only; economics not verifiable) | source-verified |

## Coverage caveats

- Seed contamination identity persists on the lot and gates exit via `seedLotExitGate`; the exact planting-time contamination stamper was traced at the state/gate level, not end-to-end through a public trigger in this pass.
- Fire/spill creation for seed/fertilizer rides the shared machinery Night seams; no planter-specific ignition tool exists or is claimed.
- The potato planter is covered as a specialist asset throughout; its seed-piece bruising path is the one open gap.
