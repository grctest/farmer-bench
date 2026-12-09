# Potato findings and fixes

Severity-ranked. Evidence is source-verified against the current tree; no runtime probe was performed. Prompt drift is Low unless a capability is actually absent.

---

## PT-01 - Warm-lifted potato lot is refused storage with the default clamp hold

- **Severity:** Medium
- **Location:** `src/farmbench/tools/registry/storage.ts#store_root_crop` (`clampHoldDays` default at 2330-2332; validation 2334-2345); `src/farmbench/engine/crop-quality.ts#potatoCureOutcome` (curingDays 5/8/14/21 at 148-155).
- **Claim vs current source:** The prompt says a potato lot can be cured and stored. Current source stamps `quality.curingDays` from soil temperature (5 when >25 C, 8 when >20 C, 14 when 7-20 C, 21 below 7 C). `store_root_crop` defaults `clampHoldDays` to that value but then rejects anything outside 10-30 with `INVALID_CLAMP_HOLD_DAYS`. A warm-lifted lot therefore cannot be stored unless the caller explicitly overrides `clampHoldDays` to >=10.
- **Why it matters:** The most common warm harvest (soil >20 C) is exactly when a cellar is most needed to cool the tubers, yet the default path rejects it. The agent sees a validation error rather than a sensible default.
- **Exact fix:** In `store_root_crop`, clamp the default to the valid band, e.g. `const clampHoldDays = Number.isFinite(raw) ? raw : Math.min(30, Math.max(10, quality.curingDays ?? 14));` and keep the strict validation for an explicit caller value. Alternatively publish curingDays as a *minimum* and default to 14 for storage while keeping the short cure as a grade input.
- **Positive regression:** harvest at soil 26 C (curingDays 5), call `store_root_crop` with no `clampHoldDays`; expect success with a 10-day hold and a notice that the warm-lift cure is short.
- **Negative regression:** call `store_root_crop` with explicit `clampHoldDays: 5`; expect `INVALID_CLAMP_HOLD_DAYS` unchanged.
- **Re-verified (enhancement pass):** `storage.ts:2329-2348` defaults `clampHoldDays` to `quality.curingDays ?? 14` and then rejects anything outside 10-30; `crop-quality.ts:148-155` returns 5 (>25 C), 8 (>20 C), 14 (7-20 C) or 21 (<7 C) (source-verified). Fix valid as written.

---

## PT-02 - The cure window is a static grade input, not a temporal cure clock

- **Severity:** Medium
- **Location:** `src/farmbench/engine/crop-quality.ts#potatoCureOutcome` (127-200), `#advanceStoredCropQuality` (1217-1592); `src/farmbench/tools/registry/storage.ts:2332`.
- **Claim vs current source:** The prompt describes a 10-14 day cure at 13-16 C before sale/storage. Current source computes `curingDays` but never advances a cure clock: there is no persisted cure-elapsed field and no pass that withholds sale or the cellar multiplier until the cure completes. `advanceStoredCropQuality` applies rot from the first stored night using `storability` computed at harvest.
- **Why it matters:** Cure is a real management decision (curing too short increases rot), but here it is instantaneous and unmanaged: the agent cannot ruin or improve a cure by timing.
- **Exact fix:** Add a persisted `cureStartedDay`/`cureCompletedDay` on `InventoryStorageQualityState` at harvest, count elapsed cure days in `advanceStoredCropQuality`, and apply a `cellarMultiplier` uplift (e.g. up to the warm/wet penalty) until `curingDays` have elapsed at 13-16 C. Expose cure progress in `potatoStorageHoldingWindow`.
- **Positive regression:** store a lot the same day it is lifted; expect a higher early rot multiplier and a "cure incomplete" advisory until day 14, then a step down.
- **Negative regression:** a lot held in the field 14+ days before storage should enter the cellar at the full protected multiplier with no double penalty.
- **Re-verified (enhancement pass):** `advanceStoredCropQuality` (`crop-quality.ts:1218-1592`) has no cure-elapsed state; `curingDays` is only the clamp default (`storage.ts:2332`), a result field (`storage.ts:2474`) and a non-negative-integer invariant (`invariants-sensing-marketing-water.ts:150-151`, `:179-180`) (source-verified). Fix valid.

---

## PT-03 - Potato outlet refusal matrix is advisory only

- **Severity:** Medium
- **Location:** `src/farmbench/tools/registry/markets-specialty.ts:1591` (`potatoGradeAdvisory`), `src/farmbench/engine/crop-quality.ts#POTATO_GRADE_OUTLET_ROWS` (2360-2376), `#cropQualitySaleOverlay` (`advisoryOnly: true`, 2400-2477).
- **Claim vs current source:** The prompt asks whether a US No.2 or sample lot earns less or is refused per outlet. The matrix says `processor` refuses `sample`, but the settlement path only attaches the decision as a disclosure field; no refusal is raised and the lot settles at the sample grade discount.
- **Why it matters:** An advertised refusal is not consequential, so an agent can sell a sample lot to a processor that is documented to refuse it. This is economically optimistic and misleading.
- **Exact fix:** In `markets-specialty.ts` before `postSpecialtySettlement`, branch on `potatoOutletGradeDecision(outletId, grade) === 'refuse'` and return a `CROP_QUALITY_REFUSED`-style code with `enablingTool` (e.g. `sell_spot` or `manage_storage`); apply a bounded extra haircut for `discount`.
- **Positive regression:** a `sample` potato lot sold to `processor` is refused with a specific code.
- **Negative regression:** a US No.1 lot to `processor`, and a sample lot to `food_hub`, still settle.
- **Re-verified (enhancement pass):** `markets-specialty.ts:1585-1610` still attaches `potatoGradeAdvisory` as data only; `POTATO_GRADE_OUTLET_ROWS` is at `crop-quality.ts:2360-2366`; `cropQualitySaleOverlay` still declares `advisoryOnly: true` (`crop-quality.ts:2424`) (source-verified). Fix valid.

---

## PT-06 - `deliver_to_coop` is bushel-only, so root lots cannot use it (shared with sugar beet)

- **Severity:** Medium
- **Location:** `src/farmbench/tools/registry/community.ts:513-519` (`if (lot.unit !== 'bu') return VALIDATION_ERROR`; the original citation 508-516 pointed at the lot-selection block, which now starts at 503).
- **Claim vs current source:** Potato lots are `cwt`, sugar-beet lots are `t`; the dedicated co-op delivery tool accepts only bushel grain. Root crops must instead use `sell_direct` on the `coop_contract` channel.
- **Why it matters:** The agent-facing co-op delivery path is inconsistent: a root crop in the coop channel cannot be delivered through the named tool, producing a `VALIDATION_ERROR` that looks like the lot is invalid.
- **Exact fix:** In `deliver_to_coop`, accept `isRootWeightUnit(lot.unit)` and route root quantities through `settledLotPriceCents` with the same capacity/standing gates; or reject with a specific `ROOT_LOT_USE_SELL_DIRECT` code and `enablingTool: 'sell_direct'`.
- **Positive regression:** a `t` sugar-beet lot can be delivered to the co-op and posts cash once.
- **Negative regression:** a bushel grain lot still settles exactly as before.
- **Re-verified (enhancement pass):** the guard is at `community.ts:513-519`; potato `cwt` and sugar-beet `t` lots are both refused with `VALIDATION_ERROR` (source-verified). Fix valid.

---

## PT-04 - Pollination claim drift

- **Severity:** Low
- **Location:** `src/farmbench/catalog/data/crops/potato.json:71-73` (flags `["root_crop","row_crop"]`, `pollination_effect: null`); `src/farmbench/engine/bees.ts:626-647` (`CROP_POLLINATION` has no potato row).
- **Claim vs current source:** The prompt says potato carries `pollination_dependent` (fs25_boosted). Current catalog has neither the flag nor an effect, and the engine has no potato pollination row, so `harvestPollination` is neutral.
- **Why it matters:** Documentation/prompt drift only; potato tuber yield does not need pollination, so no capability is lost, but an auditor or agent reading the prompt expects a pollination interaction that does not exist.
- **Exact fix:** Correct the prompt/catalog description to `root_crop, row_crop` with `pollination_effect: null`. If a boost is intended, add the flag, effect and `CROP_POLLINATION.potato` row together (the loader at `catalog/loader.ts:488` enforces flag/effect agreement).
- **Positive regression:** catalog parse succeeds and `pollinationSensitivity('potato')` stays 0.
- **Negative regression:** adding only a flag without an effect must still fail the loader check.
- **Re-verified (enhancement pass):** `potato.json:71-72` still has `pollination_effect: null` with `["root_crop","row_crop"]`, and `CROP_POLLINATION` (`bees.ts:626-647`) still has no potato row (source-verified). Fix valid.

---

## PT-05 - `rootHoldingDays` collapses the published 7-14 day potato window to 11 days

- **Severity:** Low
- **Location:** `src/farmbench/engine/crop-quality.ts#rootHoldingDays` (358-379), specifically `Math.round(clamp((hours.min + hours.max) / 48, 10, 30))`.
- **Claim vs current source:** The catalog potato profile is 168-336 h (7-14 d) but the function averages to 10.5 and clamps the minimum to 10, returning 11 days. The 7-day lower bound and 14-day upper bound are lost, and the same clamp forces every root crop to at least 10 days.
- **Why it matters:** Holding-window alerts and cellar rot timing are keyed to a single averaged number that misstates the published band; a lot at 8 days is treated as "inside" a window the catalog says it has already half-exceeded.
- **Exact fix:** Preserve the band, e.g. return `{ minDays, maxDays }` and use `maxDays` for hard alerts and `minDays` for the optimal window; at minimum change the clamp to `[7,30]` for potato.
- **Positive regression:** a potato lot held 8 days raises no hard alert but is flagged past the optimal 7-day point at 10 days.
- **Negative regression:** sugar-beet (240-720 h -> 20 d) keeps its current behaviour.
- **Re-verified (enhancement pass):** `rootHoldingDays` (`crop-quality.ts:358-379`) still computes `Math.round(clamp((168+336)/48, 10, 30)) = 11` for potato and 20 for sugar beet (source-verified). Fix valid.

---

## Items checked and found resolved (not re-reported)

- Crop-scoped `potato_planter_4row` / `potato_harvester_2row` and the mandatory plow are live through `headerCoversCrop` and the plow markers.
- Caller-controlled sale pricing is blocked by `settledLotPriceCents`.
- `waterStressKyDiagnostics` is published from observation (the live water-stress path is the ET deficit; `waterStressFactor` is advisory by design).

---

## New findings (enhancement pass)

### NEW-01 - Zoned potato harvest bypasses the potato cure/grade settlement and mints a bushel grain lot

- **Severity:** High
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/crop-zone-commit.ts:349-377` (non-flower zone planting passes no `yieldUnit`), `:488-512` (zone harvest passes no moisture/combine data); `src/farmbench/engine/crop-zones.ts:504-505` (zone GDD), `:1092` (`moisture = input.moisturePct ?? null`), `:1123` (`harvestGrade(...)` is the grain ladder), `:1131` (lot id), `:1136` (`unit: stand.yieldUnit`), `:1132-1155` (`harvestToInventory` with no storage quality).
- **Claim vs current source:** a potato zone planted through `plant_field` with `zoneId`/`zones[]` gets the `plantZone` default `yieldUnit: 'bu'` (`crop-zones.ts:544`) and is harvested by `harvestZone`, which grades only on generic grain moisture/test weight and never calls `harvestQualityOverlay`/`potatoCureOutcome`. The lot has no `storageQuality`, so `store_root_crop` rejects it twice: `INVALID_ROOT_UNIT` (`storage.ts:2302-2311`) and `NO_ROOT_QUALITY` (`:2313-2325`). The US No.1/No.2/sample ladder, bruise ceiling, storability and 1-12%/30-day storage loss never apply.
- **Why it matters:** the opening scenario is zoned (`scenario.ts:726-744`), so the default path silently bypasses the entire potato grading and storage loop this report describes; the agent gets a grain-graded "potato" bushel lot that cannot be cellared.
- **Exact fix:** in `harvestZone`/`applyZoneDECommit`, run the whole-field `harvestQualityOverlay` branch for specialty crops (potato cure inputs, `storageQuality`, catalog yield unit), or refuse zone planting for root/produce handling classes with an explicit `ZONE_HARVEST_UNSUPPORTED` plus `enablingTool: plant_field`. Fix the shared helper once; the same root cause is reported as `SBA-01` (soybean), `CAN-01`, `SUF-01`, `WW-C02` and NEW-01 in the pumpkin and sorghum reports.
- **Positive regression:** plant and harvest a potato zone; the lot is `cwt`, carries `curingDays`/`storability`, and a sample-grade lot is priced below US No.1.
- **Negative regression:** a corn zone harvest is unchanged, and a whole-field potato harvest still produces the same lot it does today.

## Enhancement pass summary

| ID | Disposition |
|---|---|
| PT-01 | Confirmed (`storage.ts:2329-2348`) |
| PT-02 | Confirmed (`crop-quality.ts:1218-1592`) |
| PT-03 | Confirmed (`markets-specialty.ts:1585-1610`) |
| PT-04 | Confirmed (`potato.json:71-72`; `bees.ts:626-647`) |
| PT-05 | Confirmed (`crop-quality.ts:358-379`) |
| PT-06 | Confirmed; line citation refreshed 508-516 -> 513-519 |
| NEW-01 | New: zoned potato harvest bypasses cure/grade and root storage |

Counts: 6 confirmed / 0 corrected / 0 invalidated / 1 new. No finding was superseded or invalidated. Every claim is source-verified; no runtime probe was authorized, so runtime behaviour remains not re-probed.

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-ZONED-SETTLE` - Zoned harvest settles moisture/grade/combine/storage/straw/nutrients like whole-field. Source: `engine/crop-zones.ts; engine/crop-zone-commit.ts; engine/crop-completion.ts`. Test: `tests/unit/engine/enh-zoned-harvest-settlement.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
