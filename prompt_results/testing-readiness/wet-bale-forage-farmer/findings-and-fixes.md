# Findings and fixes

Re-derived on 2026-12-29 from the current tree and fixed-seed (`1`) runtime probes for
`prompts/testing_prompts/44-wet-bale-forage-farmer.md`.

Method: `source-verified` + `runtime-probed` (seed `1`) + `test-run` (Bun 1.5.0).

| Id | Severity | Finding | Exact fix |
|---|---|---|---|
| F-01 | High | **15 forage tests fail on the current tree.** `forageSourceMatches` now refuses `alfalfa` on a field with no matching stand, and `assertForageState` requires a backing inventory row, but the fixtures predate those guards. Masked regressions hide storage-physics breakage. | Add an alfalfa stand in `tests/unit/engine/forage.test.ts` (`settled`, `readyWindrow`) and `tests/unit/engine/wave-e-agent-readiness.test.ts` (`spoiledBale`); add the backing inventory row in `tests/unit/entity-readiness/crops-alfalfa.test.ts` (ALF-02 `damp`) and `tests/unit/entity-readiness/equipment-baler-hay-equipment.test.ts` (BALER-002/012/019); refresh the stale source string in BALER-016/017/018. No production code change. |
| F-02 | Medium | **`advanceForageNight` provenance `qualityPct` decay is effectively dormant for legal bales.** The `−2` branch requires `moisturePct >= WET_BALING_SEVERE_MOISTURE_PCT` (22), which `baleForage` hard-refuses; the `−1` roll fires at `monthlyLossPct/100/30` (0.133%/night field, 0.0167%/night barn). Seed `1` held `qualityPct` at 92 for 180 nights while inventory grade dropped to `sample`. | In `src/farmbench/engine/forage.ts#advanceForageNight`, drive the moisture penalty from the safe-band excess (e.g. `moisturePct > FORAGE_CROPS[lot.cropId].safeMoistureBandPct[1] → −2` on a deterministic cadence) rather than the unreachable severe gate, or drop provenance `qualityPct` from the contract and make `observe.ts`/`manage_forage status` publish the inventory grade. Add a dry-vs-over-moisture regression. |
| F-03 | Medium | **`moistureMultiplier` (1.6×) is unreachable for accepted bales.** Both `advanceForageNight` and `advanceStoredCropQuality` use `moisturePct > 22` (or `>= 22`) for the multiplier, so a 20% bale spoils at the same monthly rate as a 16% bale. Only combustion responds in the 18–22% band. | In `src/farmbench/engine/forage.ts#advanceForageNight` and `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality`, scale the multiplier monotonically above the crop's safe band (e.g. `moisturePct > safeMax → 1.25`, `>= severe → 1.6`) so persisted moisture changes the monthly loss before it reaches the hard gate. Add a seed-fixed unit test. |
| F-04 | Medium | **No barn cost is modelled.** `FORAGE_STORAGE.barn.costCentsPerKg` is 0 (and `field` is also 0; only `bag` 2 and `bunker` 1 cost anything). The prompt's “avoided barn cost” cannot be realised or offset explicitly. | Price roofed storage in `src/farmbench/engine/forage-constants.ts#FORAGE_STORAGE` (e.g. `barn.costCentsPerKg: 1`) and/or document in `lat.md/crops.md#Forage enterprise` that barn storage carries no per-kg fee, only lower spoilage. Make the field-vs-barn trade-off explicit in `manage_forage status`. |
| F-05 | Low | **Forage invariant does not assert integer quantity, provenance↔inventory equality, or reconcile ration withdrawals.** `assertForageState` checks `Number.isFinite(quantityKg)` only; `consumeStoredForage` reduces a hay row without updating the provenance lot, so `lot.quantityKg` lags until the next `advanceForageNight` (`trackedKg = min(lot, held)`). | In `src/farmbench/engine/state/invariants-extra.ts#assertForageState`, add `Number.isSafeInteger(item.quantityKg)` and, when the backing row exists, `item.quantityKg === row.quantity`. In `src/farmbench/engine/livestock-nutrition.ts#consumeStoredForage`, sync the matching `extendedSystems.forage.lots[].quantityKg` (or have the caller call a shared reconcile helper). |
| F-06 | Low | **`baleForage` is private** while the prompt cites `forage.ts#baleForage` as a symbol; auditors cannot call it directly. | Either export it (it is a pure internal seam) or document in `lat.md/crops.md#Forage enterprise` that the public entry is `applyForageWorkOrderCompletion`. No behavioural change required. |

## Positive confirmations

- `FORAGE_STORAGE` field-stack vs barn monthly loss is live on the Night tick and reaches
  inventory grade and NAV (seed `1`, 180 nights: field −20.9% mass, barn −2.8%).
- A 20% bale carries a 50% nightly combustion draw and a 14.5% one-night inventory+ledger
  loss; a 24% bale is hard-refused with `WET_BALING_COMBUSTION_RISK` and keeps its windrow.
- `advanceStoredCropQuality` downgrades the inventory lot on the same clock
  (`US No. 1 → US No. 2 → sample`).
- Quantities and cents remained integer-safe; `assertStateInvariants` passed after losses.
- Weather drives windrow moisture: rain adds +9 points and a `rainHits` counter per day,
  and the initial cut moisture tracks relative humidity.

## Notes

- No gate, documentation rule or golden file was weakened to make the tactic succeed.
- Prior report contents were replaced; this run re-derives findings from the current tree
  and adds runtime probes.


## Implementation status

Implemented and verified on 2026-12-31 against the current tree.

| Id | Severity | Status | Files and symbols changed | Test / probe evidence |
|---|---|---|---|---|
| F-01 | High | **Implemented and verified** | `tests/unit/engine/wave-e-agent-readiness.test.ts` (`base`, `forageOrder`, `nightClockForDay`, S7 fixture); `tests/unit/entity-readiness/crops-alfalfa.test.ts` (ALF-02 `damp` inventory row); `tests/unit/entity-readiness/equipment-baler-hay-equipment.test.ts` (BALER-002 recorded-only positive, BALER-011 synthetic forecast + `forageForecastDays` day scan, BALER-012 staged ready windrow, BALER-016/017/018 source anchor, BALER-019 `L-FORAGE-FULL` row) | `bun test` on the four suites: forage 15 pass, wave-e 6 pass, crops-alfalfa 34 pass, baler 25 pass |
| F-02 | Medium | **Implemented and verified** | `src/farmbench/engine/forage.ts#advanceForageNight` (`FORAGE_DAMP_QUALITY_CADENCE_DAYS`, safe-band excess penalty) | `a damp field bale spoils faster and loses provenance quality` (forage.test.ts); seed-`1` probe: 20% quality 92 → 84 over 30 nights |
| F-03 | Medium | **Implemented and verified** | `src/farmbench/engine/forage-constants.ts#forageMoistureSpoilageMultiplier`, `#forageSafeMoistureMaxPct`; `src/farmbench/engine/forage.ts#advanceForageNight`; `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` | `the stored-lot moisture multiplier scales above the safe band` and `a damp field bale spoils faster...` (forage.test.ts); probe multiplier 1 / 1.25 / 1.6 / 1.6 at 16 / 20 / 22 / 24% |
| F-04 | Medium | **Implemented and verified** | `src/farmbench/engine/forage-constants.ts#FORAGE_STORAGE` (`barn.costCentsPerKg: 1`); `manage_forage status` already publishes `monthlyLossPct` + `costCentsPerKg` per storage | `barn storage carries a per-kg cost the field stack avoids` (forage.test.ts); seed-`1` probe: barn bale charges 18,987c, field stack 0c |
| F-05 | Low | **Implemented and verified** | `src/farmbench/engine/state/invariants-extra.ts#assertForageState` (`Number.isSafeInteger`, quantity == row.quantity); `src/farmbench/engine/forage.ts#syncForageProvenance`; `src/farmbench/engine/livestock.ts` (reconcile after a tick) | `a provenance lot must match its backing inventory row` (forage.test.ts); `every-tick-validation.test.ts` 11 pass; `invariants-wave10-livestock.test.ts` 10 pass |
| F-06 | Low | **Implemented and verified** | `src/farmbench/engine/forage.ts#baleForage` now exported | `baleForage is a published seam that mints the lot directly` (forage.test.ts) |

### Intentional behavioural changes

- **Barn storage now carries a per-kilogram charge** (`FORAGE_STORAGE.barn.costCentsPerKg`
  moved 0 → 1) so the prompt's "avoided barn cost" is a real number to trade against the
  field-stack spoilage. Baling 18,987 kg into a barn costs 18,987c; a field stack costs 0c
  but spoils 8× faster, so the field stack still never beats the barn.
- **A bale accepted above the safe moisture band now spoils faster** (1.25× the published
  monthly band; 1.6× at/above the 22% severe gate) and loses provenance quality on a
  deterministic weekly cadence, instead of sitting at a flat rate until an unreachable
  severe gate.
- `assertForageState` now requires an integer quantity and equality with the backing
  inventory row; any path that drains a hay/silage row must keep the provenance lot in
  step (`syncForageProvenance`).

### Golden / reference comparability

`FORAGE_STORAGE.barn.costCentsPerKg = 1` and the moisture multiplier change the cents path
of any run that bales hay, so stored golden/reference cash and inventory artifacts that
include a bale will differ from the previous tree. They were not regenerated here
(`bun run golden:update` / `bun run reference:year` are out of scope); the change is
deliberate and engine-derived.
