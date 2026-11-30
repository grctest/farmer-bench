# Consequence audit — tractors and drawbar implements (fresh source-only analysis)

## Scope

Six catalog assets: `utility_tractor_75`, `row_crop_tractor_150`, `row_crop_tractor_300`, `chisel_plow_12ft`, `field_cultivator_15ft`, `subsoiler` (see `src/farmbench/catalog/data/equipment.json`, machines list). Opening `MachineState.machineId` and `equipmentId` both equal catalog ids; purchased units receive generated `machineId` values. Shared systems (scheduler, shop, ledger/scoring, fire/spill, hire) are traced only as coupling paths.

## Overall verdict: Partially functional

Prior-audit fire, fuel-grade, spill and cleaning gaps now verify as wired with live Night/tool callers (see findings-and-fixes.md, Resolved since prior audit). Two narrow gaps remain open: no drawbar/shank-specific structural hazard (generic wear/breakdown path only) and thin T3/high-draft cost surfacing at quote time.

## Technical result: Partially functional

Wear, breakdown, calibration (tyre/depth), attachment gating, cold-start/exposure, fire, spill, fouling refusal, repair, lay-up, custom-hire window, sale/auction and ledger/NAV settlement all trace to live symbols with callers. Drawbar/shank structural failure has no part-specific hazard symbol (Medium); T3 qualification and ballast/weight uplift cost is easy to misread before committing draft work (Low).

## Economic result: Not verifiable

Source-only audit. No runtime probe was run, no tests/lint/typecheck/`lat check`/providers were executed, and no sale, auction, hire or repair was executed against a live dispatcher. Economic viability claims would require a probed run and are therefore not made.

## Run identity

Seeds 1/2/3, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`. Horizon 365 days; 730 days for year-boundary claims. `realism_v1` noted only where zone/grid paths matter (not material here). Runtime behavior is NOT re-probed; no authorized probe was requested or run.

## Evidence classes used

- **source-verified**: symbol read in current source with a live caller traced in this pass.
- **committed-artifact**: file/symbol present in the repo snapshot but caller chain not fully re-traced here.
- **historical**: prior `prompt_results/` content, used only as a lead and never as proof.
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
| 7. Recoverable at real cost | Partially holds (F-T6 structural granularity) | source-verified |
| 8. Valued and refused correctly | Holds | source-verified |
| 9. Settled and durable | Holds | source-verified |
| 10. Repeatable and economical | Partially holds (technical only; economics not verifiable) | source-verified |

## Coverage caveats

- Fire ignition probability (`MACHINE_NIGHT_FIRE_ANNUAL_PROBABILITY`) and spill creation are Night/system-driven; exact public trigger tools were traced via `createMachinerySystem`, not via a dedicated arson tool.
- Fuel-grade contamination identity (`stampMachineFuelQuality`) is persisted on the machine; downstream soil/crop/water spread beyond fuel/wear uplift was not claimed.
- Drawbar/shank/tyre structural breakage shares the generic condition/breakdown path; no part-specific hazard symbol was found.
