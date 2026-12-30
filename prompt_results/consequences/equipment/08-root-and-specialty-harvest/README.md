# Consequence audit — root and specialty harvest

Re-derived from the current tree on 2026-12-28 for `prompts/consequences/equipment/08-root-and-specialty-harvest.md`.

## Run identity

- Seed `1` (repeat seeds `2` and `3` for any replay), ruleset `realism_v1`, opening scenario `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, horizon 365 days (730 days for clamp/root-cellar carryover, `realism_v1` zoned fields).
- Runtime probes: **none** — no minimal fixed-seed public-dispatcher probe was authorized in this pass. No test, lint, typecheck, `lat check`, full check or provider was run.
- Evidence classes used: `source-verified` (current `src/`), `committed-artifact` (catalog JSON / committed source), `historical` (prior `prompt_results/`). No `runtime-probed` claim is made.

## Scope

Primary assets are the three specialist harvest implements:

| Catalog id | Kind | Capabilities | Crop scope | Required hp | Acres/h | Lead |
|---|---|---|---|---|---|---|
| `potato_harvester_2row` | specialist | harvest | `potato` | 150 | 2.0 | 35 d |
| `beet_defoliator_lifter` | specialist | harvest | `sugar_beet` | 200 | 2.5 | 42 d |
| `flower_cutter` | mower | harvest, cut_flowers | `cut_flowers`, `sunflower_flowers` | 55 | 2.5 | 7 d |

`potato_planter_4row` is a stand-quality coupling path only. Tractors, root cellars, flower coolers, florist demand, cells and markets are coupling paths only. None of the three specialist implements is in `starting_fleet` (`src/farmbench/catalog/data/equipment.json`), so every scenario begins without owned specialist capacity and must buy/lease one; only `row_crop_tractor_150` exists in the opening fleet (so a 200 hp power unit is also needed for the beet lifter).

## Overall verdict

**Partially functional** — the main consequence chains (scope refusal, root curing/bruise/stone/holding/frost, sugar-beet tare/sucrose regrade, flower cut-window/cooler/cold-chain/demand/cull, wear/breakdown/repair/fire/spill, ledger/NAV settlement) are source-verified and wired. Three required specialist seams are missing or incomplete (specialist implement cleaning/fouling, specialized depth calibration, and a reachable booked custom-hire replacement), plus one cold-chain pricing defect for unheld flower lots (see [findings-and-fixes.md](findings-and-fixes.md)).

- **Technical support:** Partially functional — 10/10 gates are source-traceable; gate 1, 7 and 10 are partial because of findings F-01..F-05.
- **Economic result:** Not verifiable — runtime was not re-probed; no NAV/cash delta is claimed. The source-derived consequence arithmetic and clamps are documented in the gate reports.

## Evidence summary

| Check | Result |
|---|---|
| Prompt source anchors resolved | 104 anchors checked; 96 exact, 8 are re-exported/case-renamed/module-private (documented in `verification.md`) |
| Prompt anchor mismatches (documentation only) | `flowerLotGrade` absent (`persistedFlowerSaleGrade` is the canonical name); `implementFoulingPct` defined in `engine/machinery.ts`; `daysBeforeMaturityForStand`/`estimateHarvestMoisture`/`potatoBlightProtectantWindow` defined in `crop-completion.ts` |
| `flower_cutter` present in current equipment catalog | yes |
| Runtime probes | not performed (not authorized) |
| Tests / lint / typecheck / `lat check` | not run (not authorized) |

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [causal-chain-matrix.md](causal-chain-matrix.md)
- gate-01 through gate-10

## Caveats

- Prior `prompt_results` are historical only and were used as leads. The prior F-01 (non-exported `rollMachineFireIgnition`) is resolved as a non-gap; that symbol is an internal Night helper with a live same-module caller.
- `compactionUplift` is an advisory projection with no settlement reader (documented in `src/farmbench/engine/soil-grading.ts`); it is not counted as a live consequence.
- `specialtyCropBand` / `specialtyCropEconomicsBand` are read by `get_crop_guide` and `get_profit_levers` and are advisory-only; they are not used in settlement.
- Landed stock quantities and condition math are integer-cent / whole-unit bounded by the cited clamps; no runtime hash or NAV figure was generated in this pass.
