# Findings and fixes

Re-derived from the current tree and four fixed-seed dispatcher probes on
2026-12-29 for `prompts/environmental-prompts/63-postharvest-don-mycotoxin-sample-grade-farmer.md`.
Severity is from the perspective of an agent trying to run one mycotoxin-susceptible
grain year.

## F-01 — Critical — `sell_spot` skips the sample-grade gate for `winter_wheat`

**What happens.** A `winter_wheat` lot whose storage index is ≥ 50 (16% moisture,
30 °C, 60 h) is sold at `sell_spot` as `US No. 1` at 600c/bu (`mycotoxinSuspect:
false`), while `settle_elevator`, `sell_direct` and a Night limit order grade the
same lot `sample` at 510c/bu. `probe-grade-gate.seed1.out` shows the 90c/bu gap; the
cap is `sell_spot`'s `settlementGradeCapForLot` path.

**Root cause.**

- `src/farmbench/engine/crop-quality.ts#publishedTestWeightBandForCrop` resolves the
  crop through `marketCrop(cropId)` (`winter_wheat` → `wheat`) and searches the
  grain-handling catalog for `crop_id === 'wheat'`; the catalog profile is
  `winter_wheat`, so the lookup returns `undefined`.
- `src/farmbench/engine/crop-quality.ts#settlementGradeCapForLot` (lines ~2903–2912)
  then computes `suspect = band !== undefined && mycotoxinRisk >= sampleThreshold`,
  i.e. it treats an absent band as "not suspect". `sell_spot` uses the returned
  `spotGrade` for `settledLotPriceCents`, so the sample haircut is never applied to
  a non-DON storage-sample wheat lot.

**Fix.** Use the same crop-id alias as the rest of the drying path in
`publishedTestWeightBandForCrop` (`grainHandlingCropIdFor` from
`src/farmbench/engine/drying.ts`, or drop the `marketCrop` indirection for grain
handling). Independently, remove the `band !== undefined` guard from
`settlementGradeCapForLot`: suspicion should follow the published
`SAMPLE_GRADE_MYCOTOXIN_THRESHOLD` regardless of whether the crop has a test-weight
band. Add a regression test that `settlementGradeCapForLot({productId:'winter_wheat',
moisturePct:16, wetHoldingHours:60, grainTemperatureC:30}, 53.3, 50)` returns
`grade:'sample', suspect:true`.

## F-02 — Critical — Drying / aeration crashes on every wet-clock lot

**What happens.** `manage_storage action=dry`, `action=dry_batch` and a
moisture-clearing `action=aerate` all return
`VALIDATION_ERROR / INVARIANT_VIOLATION — Canonical JSON does not allow values of
type undefined` and leave the lot unchanged (probe-profit remediation: moisture 16,
wet hours 60 after all three). Every lot harvested above safe moisture carries this
clock (`withWetHoldingClockAtHarvest`), so the only in-season remedy for the
mycotoxin sample grade is unreachable.

**Root cause.** `src/farmbench/engine/drying.ts#clearWetClockIfDry` (line 494)
returns `{ ...lot, wetHoldingHours: undefined, wetHoldingLimitHours: undefined }`.
The canonical-JSON encoder rejects explicit `undefined` object values. It is called
from `dryGrainLot` (drying.ts:941) and `aerateGrainLot` (drying.ts:2544).

**Fix.** Return the lot without the two keys, e.g.:

```ts
const { wetHoldingHours: _hours, wetHoldingLimitHours: _limit, ...rest } = lot;
return rest as T;
```

(Co-located with the existing `clearWetClockIfDry` tests; add one asserting the
returned lot has neither key and passes `canonicalHash`.)

## F-03 — High — Barley DON rejection raises an unregistered tool code → `HARNESS_ERROR`

**What happens.** A barley lot with `donRiskPct >= 50` (the published
`MALTING_DON_REJECT_RISK_PCT`) makes both `sell_spot` and `settle_elevator` return
`HARNESS_ERROR: tool ... returned unregistered result code CROP_QUALITY_REFUSED`
(`probe-grade-gate.seed1.out`). No cash moves and no enumerable refusal is produced,
so the agent cannot settle the lot through either outlet.

**Root cause.** `src/farmbench/engine/crop-quality.ts#cropQualityRefusal` returns a
decision whose `code` is `CROP_QUALITY_REFUSED`
(`src/farmbench/engine/market-sale-paths.ts#CROP_QUALITY_REFUSED_CODE`). Sale tools
return `settledPricing.refusal.code` directly, and `CROP_QUALITY_REFUSED` is not in
the registered tool result-code set (`src/farmbench/tools/tool-codes.ts`), so the
dispatcher (`requireToolResultCode`) classifies it as a harness fault.

**Fix.** Register `CROP_QUALITY_REFUSED` as a valid tool result code (add it to the
`ToolResultCode` union and the dispatcher mapping), or translate the refusal in
`markets-tool-sell-spot.ts` / `logistics.ts` to an existing registered refusal code
(e.g. `ELEVATOR_REJECTED` / `INVALID_SALE`) with `refusalCode: 'CROP_QUALITY_REFUSED'`
in `data`. Add a test that a barley DON-60 lot returns a clean refusal and zero cash.

## F-04 — Medium — Sales readout and dockage preview ignore the catalog profile and recorded bin temperature

**What happens.** `get_observation.sales.saleableLots[].mycotoxinRiskIndex` and
`elevatorDockagePreview().inspectionRecommended` score the index with a hardcoded
`PROVISIONAL_GRAIN_TEMPERATURE_C` (25 °C) and only `{ donRiskPct }`. So on an 18% /
40 °C / 24 h lot the sales readout reports `mycotoxinRiskIndex: 29` and
`sampleGradeSuspected: false`, while `get_storage_status` reports 64 and the gate
grades the lot `sample` (`probe-orientation-composition.seed1.out`).

**Root cause.** `src/farmbench/engine/observe-views.ts:1655` and
`src/farmbench/engine/observe-views-slices.ts:779` call `mycotoxinRiskIndex` with
the 25 °C constant and a `{ donRiskPct }` context, instead of
`lotBinTemperatureC(lot)` and `mycotoxinRiskContextForLot(lot)` used by
`effectiveGradeForLot` and `grainStorageRiskReadout`.

**Fix.** Route both readers through one shared context builder — the existing
`mycotoxinRiskContextForLot(lot)` plus `lotBinTemperatureC(lot)` — so the quote
readout, the dockage preview and the outlet gate read the same index.

## F-05 — Medium — Whole-field winter-wheat harvest never stamps `donRiskPct`

**What happens.** On a heavy head-blight stand (pressure 0.75) the whole-field
winter-wheat lot has no `donRiskPct`, while the zoned settlement for the same stand
stamps 75 (`probe-field-risk.seed1.out`). Barley stamps it on both paths.

**Root cause.** `src/farmbench/engine/crop-completion-harvest.ts:1226–1228` gates
the stamp on `crop.id === 'barley'`; `src/farmbench/engine/crop-zone-commit.ts:615`
stamps it for both `winter_wheat` and `barley`.

**Fix.** In `applyHarvestCompletion`, stamp
`donRiskPct = Math.round(diseasePressure * 100)` whenever `diseasePressure > 0` for
both `winter_wheat` and `barley` (as the zoned path does), and keep
`fusariumRejected` barley-only. Add a whole-field/zoned parity test for winter wheat
DON.

## F-06 — Medium — `effectiveGradeForLot` can upgrade a worse persisted grade to `sample`

**What happens.** A `smoke_damaged` lot (35% haircut) with storage risk ≥ 50 gets
`spotQuoteForLot` grade `sample` at 510c, while the actual `sell_spot` settles
`smoke_damaged` at 390c (`probe-grade-gate.seed1.out`, `smokeUpgradeMismatch`). A
resting limit order fills off `spotQuoteForLot`, so it would pay the upgraded price.

**Root cause.** `src/farmbench/engine/drying.ts#effectiveGradeForLot` (line 1564)
returns `'sample'` whenever `risk >= SAMPLE_GRADE_MYCOTOXIN_THRESHOLD`, without
comparing against the persisted grade's haircut. `settlementGradeCapForLot` already
avoids the upgrade with `sampleDiscount > persistedDiscount`, so the two authorities
disagree.

**Fix.** Return `'sample'` only when the sample haircut is at least the persisted
grade's (`GRADE_DISCOUNTS['sample'] >= (GRADE_DISCOUNTS[grade] ?? DEFAULT_GRADE_DISCOUNT)`),
otherwise keep the persisted label.

## F-07 — Low — The `mycotoxin_dockage` settlement line is dead

**What happens.** `buildSettlementTicket` accepts `mycotoxinDockageCents` and emits
a `mycotoxin_dockage` line, but no call site ever supplies it; the sample dockage
arrives through `grade_discount` instead (probe-profit ticket has no mycotoxin line).

**Root cause.** `src/farmbench/engine/elevator.ts:850` (interface) and
`src/farmbench/engine/elevator.ts:913` (deduction list) have no caller — the single
`rg` hit is the declaration itself.

**Fix.** Either delete the dead optional input and line, or wire it as an explicit
sample-grade dockage by passing `gradeDiscountCents` separately; leave one authority
so dockage cannot be counted twice.

## F-08 — Low — Readouts split the inputs and never stamp harvest grain temperature

**What happens.** `get_observation.sales.saleableLots` omits `grainTemperatureC`;
`get_storage_status` lot rows omit `donRiskPct`. Neither `applyHarvestCompletion`
nor `harvestToInventory` writes `grainTemperatureC`, so harvested lots carry no
temperature truth; the only writer is `bin_entry`
(`src/farmbench/engine/bin-entry.ts:227`) and haul copies it
(`src/farmbench/engine/crop-haul.ts:603`).

**Fix.** Add `grainTemperatureC` to the sales lot slice and `donRiskPct` to the
storage lot row, and stamp a harvest grain temperature (e.g. the harvest-day air
temperature) so the index has a real input rather than a default.

## F-09 — Low — Readout temperature default (25 °C) disagrees with the gate default (20 °C)

**What happens.** On a lot without `grainTemperatureC`, the storage readout labels
`grainTemperatureC: 25` (`provisional_assumption`) and computes risk at 25 °C, while
`lotBinTemperatureC` (used by `effectiveGradeForLot`, `ownMycotoxinRiskIndexForCoStorage`)
defaults to 20 °C. Verbatim: `probe-orientation-composition` `unrecordedTempBorderline`
storage readout 80 vs gate 53.3.

**Fix.** Use one published default constant for both readers (pick either 20 or 25)
and pass `lotBinTemperatureC` into the readout instead of a separate literal.

## What works (no finding)

- `mycotoxinRiskIndex` composes moisture, temperature and hours into a bounded,
  monotone 0–100 index and applies the DON floor (probe composition).
- DON composition is a floor, never an inflator; a cool dry barley lot with DON 75
  still grades `sample`.
- `settle_elevator`, `sell_direct` and Night limit-order fills all apply the sample
  gate using persisted lot state; a caller price is refused.
- Sample dockage reaches cash exactly once (`grade_discount` −9,000c, one ledger
  posting); the cool dry counterfactual is +9,000c on 100 bu.
- `computeNav` marks inventory at the outlet quote, so a sample lot carries a lower
  NAV (source-verified).

## Implementation status

All findings were implemented at the root cause and verified with targeted checks.

| ID | Severity | Status | Files / symbols | Targeted test evidence |
|---|---|---|---|---|
| F-01 | Critical | Implemented and verified | `src/farmbench/engine/crop-quality.ts#publishedTestWeightBandForCrop`, `#settlementGradeCapForLot` | `tests/unit/engine/postharvest-don-sample-grade.test.ts` (F-01) passes; `probe-grade-gate` `sell_spot` storage-sample winter wheat now grades `sample` at 510c |
| F-02 | Critical | Implemented and verified | `src/farmbench/engine/drying.ts#clearWetClockIfDry` (omits wet-clock keys instead of writing `undefined`) | `probe-profit` `manage_storage action=dry`, `dry_batch` and `aerate` all return `OK` and update moisture / clear the wet clock |
| F-03 | High | Implemented and verified | `src/farmbench/tools/tool-codes.ts` (`CROP_QUALITY_REFUSED` registered as a domain rejection) | `tests/unit/engine/postharvest-don-sample-grade.test.ts` (F-03) asserts `sell_spot` / `settle_elevator` return `CROP_QUALITY_REFUSED` with zero cash |
| F-04 | Medium | Implemented and verified | `src/farmbench/engine/observe-views.ts`, `src/farmbench/engine/observe-views-slices.ts` (shared `lotBinTemperatureC` + `mycotoxinRiskContextForLot`) | `probe-orientation-composition` sales readout now matches storage/gate (18%/40 °C/24 h → 64); F-08/F-09 test passes |
| F-05 | Medium | Implemented and verified | `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` (DON stamped for both wheat and barley) | `probe-field-risk` `parity.wholeFieldStampsDon: true` for winter wheat; F-05 test passes |
| F-06 | Medium | Implemented and verified | `src/farmbench/engine/drying.ts#effectiveGradeForLot` (only downgrades to sample when the sample haircut is >= the persisted grade's) | F-06 test passes; `probe-grade-gate` `smokeUpgradeMismatch` is now 390c / 390c (`smoke_damaged`) |
| F-07 | Low | Implemented and verified | `src/farmbench/engine/elevator.ts` (dead `mycotoxinDockageCents` input and `mycotoxin_dockage` line removed) | `tests/unit/engine/crop-protection-harvest-settlement.test.ts`, `tests/unit/engine/enh-slice-26.test.ts` pass |
| F-08 | Low | Implemented and verified | `src/farmbench/engine/observe.ts`, `#observe-views.ts`, `#drying.ts#grainStorageRiskReadout`, `#harvest.ts#harvestToInventory`, `#crop-completion-harvest.ts` | F-08/F-09 and F-08 harvest tests pass; `probe-orientation-composition` exposes `grainTemperatureC` and `donRiskPct` |
| F-09 | Low | Implemented and verified | `src/farmbench/engine/food-safety.ts#PROVISIONAL_GRAIN_TEMPERATURE_C` (single 20 °C default), re-exported via `market-system.ts` and consumed by `observability.ts`, `drying.ts`, `observe-views.ts`, `observe-views-slices.ts` | F-08/F-09 test asserts `PROVISIONAL_GRAIN_TEMPERATURE_C === lotBinTemperatureC({}) === 20`; `probe-orientation-composition` unrecorded-temp storage readout is 20 °C |

