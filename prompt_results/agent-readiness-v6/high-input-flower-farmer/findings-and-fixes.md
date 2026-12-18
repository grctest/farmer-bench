# Findings and fixes — high-input premium flower farmer

Scope: current `src/farmbench`, source-verified. No tests were run and no source file was modified. Severity per the prompt: Critical (core-loop blocker/state corruption/harness crash/money mint), High (advertised capability dead, materially misleading, economically exploitable, major compliance gap), Medium (partial mechanic, hidden state, material agent friction), Low (localized schema/document/helper drift).

## Summary

| ID | Severity | Title | Stage |
|---|---|---|---|
| `FL-01` | Medium | Direct florist-grade bloom-heat haircut is dead in production | 5, 6 |
| `FL-02` | Medium | Standing is not priced/gated at the two dedicated florist outlets | 7 |
| `FL-03` | Low | `get_climate` does not disclose greenhouse humidity/setpoint/mode | 1 |
| `FL-04` | Low | `BLOOM_CROPS` omits both flower ids from apiary bloom accounting | 5 |

---

## `FL-01` — Direct florist-grade bloom-heat haircut is dead in production (Medium)

**Evidence class:** source-verified.

**Current reality.**
`src/farmbench/engine/flower-quality.ts#flowerHarvestGrade` (lines 56–80) computes `heatLossPct` from `FLOWERING_HEAT_RULES[input.cropId]` (the now-present `cut_flowers`/`sunflower_flowers` keys, `timing-curves.ts` 657–674) and `input.floweringHotDays`, then subtracts it from the grade stress score. Its **only** production caller is `flower-quality.ts#evaluateFlowerQuality` (line 122), and that function's **only** production caller is `src/farmbench/engine/crop-quality.ts#harvestQualityOverlay` (lines 920–932), which passes `cumulativeQuality`, `infectionPressurePct`, `hailDamagePct`, `frostDamagePct`, `waterStressPct` and `delayedDays` — but **not** `floweringHotDays`. `FlowerQualityInput.floweringHotDays` is optional (line 41), so `hotDays` defaults to 0 and `heatLossPct` is always 0 at every real sale. The persisted counter exists (`agronomy.ts` line 1973 writes `stand.floweringHotDays`; zoned counterpart `crop-zones.ts` 835–837), so the data is available at the overlay input.

**Mitigating path (why not Critical):** bloom heat still lowers `cumulativeQuality` indirectly through `evaluateCropKillGates#floweringHeatFactor` (`crop-kill-gates.ts` 166) → `thermalQuality` (`agronomy.ts` 2020–2031; `crop-zones.ts` 803–812) → yield and grade value factor. The direct, explicit florist-grade haircut is nevertheless dead, and a hot bloom cannot apply the published `FLOWERING_HEAT_RULES` flower-band penalty to the grade it stamps.

**Exact fix.** In `src/farmbench/engine/crop-quality.ts#harvestQualityOverlay`, add the persisted counter to the `evaluateFlowerQuality` call at lines 921–932:

```ts
const flower = evaluateFlowerQuality({
  cropId: input.cropId,
  cumulativeQuality: input.stand.cumulativeQuality,
  infectionPressurePct: (input.stand.infectionPressure ?? 0) * 100,
  hailDamagePct: (input.stand.hailDamagePct ?? 0) * 100,
  frostDamagePct: (input.stand.frostDamagePct ?? 0) * 100,
  waterStressPct: /* existing expression */,
  delayedDays: input.daysDelayed,
  floweringHotDays: input.stand.floweringHotDays ?? 0, // ADD
});
```

If the zoned flower path grades through a separate call site, forward `stand.floweringHotDays` there as well; otherwise no second edit is needed. No catalog change is required: the flower keys already exist in `FLOWERING_HEAT_RULES`.

**Positive regression scenario.** Build a `cut_flowers` stand with `stage: 'flowering'`, `floweringHotDays: 3`, `cumulativeQuality: 0.95`, no other damage. Call `harvestQualityOverlay` through `applyFlowerHarvestCompletion`; assert `grade === 'florist_b'` or lower (stress `95 - 3×3 = 86 < 88`) rather than `florist_a`, and assert the settled bunch price uses the lower `GRADE_DISCOUNTS` rate. A second positive case with `sunflower_flowers` and `floweringHotDays: 2` must apply the 36 °C band's 3¢/day average loss.

**Negative regression scenario.** `floweringHotDays: 0` (or absent) must leave the grade unchanged; a non-flower crop id must not enter the flower overlay; a negative/non-finite hot-day value must be clamped to 0 as today (`flowerHarvestGrade` lines 57–59). Ensure the change does not double-apply heat: assert that a stand whose `cumulativeQuality` already reflects the hot-day `thermalQuality` loss still produces the intended single additional haircut, and adjust the coefficient in `flowerHarvestGrade` if the two paths are judged to double-count.

---

## `FL-02` — Standing is not priced/gated at the two dedicated florist outlets (Medium)

**Evidence class:** source-verified (plus **historical** corroboration from `prompt_results/agent-sales-readiness-v2/63-flower-grade-premium-farmer/findings-and-fixes.md`, used as a lead only).

**Current reality.**
`src/farmbench/engine/flower-enterprise.ts#settleFloristDemand` (470–648) prices each taken bunch with `settledLotPriceCents` using the persisted grade and market quote, but never calls `getBuyerStanding`, `buyerStandingBlock` or a standing-scaled price. The recurring-florist branch of `src/farmbench/tools/registry/markets-specialty.ts#specialtyMarketToolEntries` (notably 1330–1406) likewise contains no buyer-standing read. By contrast `src/farmbench/tools/registry/market-channels.ts#marketChannelsToolEntries` (962, 1192–1197) prices `sell_direct` through `directSalePriceCents(..., standing, ...)`. So standing is real and consequential at one florist-capable outlet but inert at the two outlets the persona is steered toward by its contract workflow. `get_market_standing` exists but its score cannot move cash at those outlets.

**Exact fix.** In `engine/flower-enterprise.ts#settleFloristDemand`, resolve the counterparty with `src/farmbench/engine/buyer-standing.ts#resolveBuyerStandingKey`/`#getBuyerStanding` (or `#getBuyerStanding` directly for the florist buyer), call `#buyerStandingBlock` before pricing (refuse `BUYER_SUSPENDED` with `enablingTool: appeal_contract_default`), and multiply the unit quote by the same standing factor `directSalePriceCents` uses, documenting it once in the ledger memo. In `tools/registry/markets-specialty.ts#specialtyMarketToolEntries` recurring-florist branch, add the same `buyerStandingBlock` gate and standing scale to `ipPayableCents` (after the IP premium/shortfall math at 1375–1406), keeping caller discounts ignored. Reuse `getBuyerStanding` as the single authority so both outlets cannot drift.

**Positive regression scenario.** Set buyer standing to 90 and settle 100 florist_a bunches through each outlet; assert cash increases by the standing-scaled amount and that `get_market_standing` reflects the same score. Set standing to 50 (neutral) and assert the unscaled quote; a delivered-on-time florist contract must raise the score and the next settlement's cash.

**Negative regression scenario.** A blacklisted/suspended buyer must be refused with `BUYER_SUSPENDED` and no ledger/inventory mutation at both outlets; a forged caller `standing` key must be ignored (echoed in `ignoredArgs`); a shortfall must still reduce payable cash; the once-key `${yearIndex}:${cropId}:${day}` must still block a duplicate settlement.

---

## `FL-03` — `get_climate` does not disclose greenhouse humidity/setpoint/mode (Low)

**Evidence class:** source-verified.

**Current reality.** `src/farmbench/tools/registry/advanced-systems.ts#climateTool` (2881–2912) returns only `regime`, `history`, `definition` and `lastUpdate*` from the multi-year climate seam. The persona's stage-1 expectation that `get_climate` shows "climate/humidity" is not met; local greenhouse humidity, setpoint, mode, degree-hours and disease factor are published by `src/farmbench/tools/registry/greenhouse.ts#manage_greenhouse` `status` case (215–277) and by `get_field_status`. The data exists; only the named read tool does not expose it.

**Exact fix.** Extend `advanced-systems.ts#climateTool.invoke` data with a bounded `greenhouse` slice derived from `state.fields.filter(f => f.greenhouseClimate !== undefined)` mirroring the greenhouse status row (`coveredAcres`, `mode`, `setpointC`, `humidityPct`, `targetHumidityPct`, `diseaseFactor`, `nextTool`), or add a documented alias from `get_climate` to `manage_greenhouse action=status` in the provider description/schema. Do not duplicate the disease-factor math: call `greenhouseDiseaseFactorForDay` as the status handler does.

**Positive regression scenario.** With an enabled greenhouse on `F-001` at 70% RH / 18 °C in `vent` mode, `get_climate` must return those values and a `nextTool`, matching `manage_greenhouse action=status` field-for-field.

**Negative regression scenario.** On the opening farm with no greenhouse, `get_climate` must return `greenhouse: []` (or omit the slice) while still returning the climate regime; no exception from a missing `greenhouseClimate` seam.

---

## `FL-04` — `BLOOM_CROPS` omits both flower ids from apiary bloom accounting (Low)

**Evidence class:** source-verified.

**Current reality.** `src/farmbench/engine/apiary-quality.ts#BLOOM_CROPS` (876–883) lists `canola, sunflower, pumpkin, potato, alfalfa, cover_mix` but not `cut_flowers` or `sunflower_flowers`. `bloomBonusForField` (902–941) therefore reports `blooming: false` and no 1.25 nectar multiplier for a hive sited on a flowering flower stand, even though `bees.ts#CROP_POLLINATION` treats both as pollination-dependent. The flower pollination path itself is unaffected; the consequence is confined to honey/forage-side colony accounting (out of scope except as hive-health input).

**Exact fix.** Add `cut_flowers` and `sunflower_flowers` to `BLOOM_CROPS` in `engine/apiary-quality.ts` (876–883), with a provisional provenance comment mirroring `bees.ts#CROP_POLLINATION`. If product intent is to keep honey forage separate, add a `FLOWER_BLOOM_CROPS` constant consumed by `bloomBonusForField` only for hive-health purposes and document that it does not affect the flower pollination factor.

**Positive regression scenario.** A hive seamed to a `cut_flowers` field at `stage: 'flowering'` must get `bloomBonusForField(...).blooming === true` and `nectarMultiplier === 1.25`, matching a canola stand, and the colony's nightly nectar flow must be unchanged versus that reference.

**Negative regression scenario.** A bare or recently mown (`cutOrdinal` inside `FORAGE_CUT_NECTAR_WINDOW_DAYS`) flower field must still return `FORAGE_DEARTH_FLOOR`/`blooming: false` through the existing cut-regrowth guard; an oilseed `sunflower` (not `sunflower_flowers`) must keep its existing entry; `pollinationFactor` for flowers must be numerically unchanged by this edit.

---

## Resolved since prior audit — not findings

Re-derived from current source (no runtime probe):

- `HI-05`: flower hive density/sensitivity in `bees.ts#CROP_POLLINATION`; live `requiredHivesPerAcre`, `canonicalPollinationFactor`, `bloomSprayHiveRisk` callers; bloom-spray hazard in `crop-completion-harvest.ts#harvestBeeHazardFactor`.
- `HI-06`, `HI-04`, `AUD-03`: flower crop ids, `FLOWER_GRADES`, `isFloristProgramme`, repeat-cut settlement, bunch-only sale gates.
- `AUD-02` (prompt-listed as still open): `FLOWERING_HEAT_RULES` flower keys (`timing-curves.ts` 657–674) and `floweringHeatGroup` routing (`crop-zones.ts` 1776–1777) are present. The remaining grade-path defect is `FL-01` at its current owner (`crop-quality.ts#harvestQualityOverlay`), not a re-report of `AUD-02`.

No invented symbols from the prompt's warning list are used anywhere in this report.
