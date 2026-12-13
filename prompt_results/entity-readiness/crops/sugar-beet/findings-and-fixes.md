# Sugar beet (`sugar_beet`) - findings and fixes

Severity-ranked and source-derived. None is runtime-probed. IDs are local to this audit (SGB-nn).
No source, test, catalog, configuration or `lat.md/` file was modified.

---

## SGB-01 - The 0.75-1.2 quality value factor cannot lift cash above the cooperative quote

- **Severity:** High
- **Location:** `src/farmbench/engine/crop-quality.ts#sugarBeetValueFactorForMeasuredQuality` (band 0.75-1.2)
  -> `#harvestQualityOverlay` (`valueFactor: sugar.valueFactor`) -> `src/farmbench/engine/crop-completion-harvest.ts`
  (`settledValueFactor`, `valueCentsPerUnit = base_price x settledValueFactor - dockage`);
  `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (`payable = Math.min(settledValueCentsPerUnit,
  gradeAdjustedMarketPriceCents)` unless `stateDerivedValueFactor` is true and the lot carries a numeric
  `settledValueFactor`).
- **Claim vs current source:** `harvestToInventory` never persists `settledValueFactor` or `qualityIndex` on
  the lot; the quality factor survives only inside book value (`valueCents`). At sale the lot's per-unit
  value is capped by the grade-adjusted market quote, so a high-sugar lot's factor above 1 earns exactly the
  quote, while a low-sugar or high-tare factor below 1 is honoured by the `min`. The `stateFactor > 1`
  branch in `settledLotPriceCents` is therefore unreachable for a sugar-beet lot. This confirms the prior
  SB-01 caveat in current source.
- **Why it matters:** The advertised 0.75-1.2 value factor is one-sided in cash; quality upside is dead even
  though the readout (stage 7/8) shows it. It is materially misleading for a cooperative crop whose whole
  economics is sucrose/tare.
- **Fix:** Persist the state-derived quality/value factor on the harvested lot (for example
  `settledValueFactor` from the overlay) and pass `stateDerivedValueFactor: true` from the outlets, so the
  existing bounded `Math.min(factor, 1.2)` branch applies. Keep the market quote as the floor for factor
  below 1.
- **Positive regression scenario:** A lot with sugar 18% / tare 5% earns more cash per tonne than an
  otherwise identical 15% / 9% lot at the same outlet.
- **Negative regression scenario:** A caller-supplied `settledValueFactor` without the state-derived flag
  still cannot raise the price; a sample-grade lot still earns the sample discount.

---

## SGB-02 - A zoned sugar-beet stand is a bushel unit with a rounded base temperature

- **Severity:** High
- **Location:** `src/farmbench/engine/crop-zone-commit.ts` (`plantZone` passes no `yieldUnit` for non-flower
  crops; `baseTempC` only from effect data); `src/farmbench/engine/crop-zones.ts:563`
  (`yieldUnit: input.yieldUnit ?? 'bu'`), `:523` (`ZONE_GDD_BASE_C.sugar_beet = 5` vs catalog 4.4);
  `src/farmbench/engine/crop-zone-commit.ts#settleZonedHarvest` (`unit: stand.yieldUnit`);
  `src/farmbench/tools/registry/storage.ts#store_root_crop` (`INVALID_ROOT_UNIT` unless cwt/t/short_ton).
- **Claim vs current source:** Planting a sugar beet through `plant_field` with `zoneId`/`zones[]` yields a `bu`
  stand at a 5 C base. The zoned lift runs the shared quality overlay (sucrose/tare/storability) but mints a
  bushel lot, which `store_root_crop` refuses with `INVALID_ROOT_UNIT`. The opening scenario is zoned.
- **Why it matters:** The clamp storage loop is unreachable for a zoned sugar-beet lot, and the thermal
  basis differs from the catalog (1,550 C-days at 4.4 C).
- **Fix:** Pass the catalog yield unit and GDD base for every crop in the zone planting branch (not only
  flowers), and align `ZONE_GDD_BASE_C` with the catalog where it exists. Add a root-unit assertion at zoned
  settlement.
- **Positive regression scenario:** A zoned sugar-beet lift produces a `t` lot that `store_root_crop` accepts
  and whose GDD target/base match the catalog.
- **Negative regression scenario:** A corn zone lift is unchanged and still `bu`.

---

## SGB-03 - `deliver_to_coop` refuses tonne lots for a co-op-only crop

- **Severity:** Medium
- **Location:** `src/farmbench/tools/registry/community.ts#deliver_to_coop` (`if (lot.unit !== 'bu') return
  VALIDATION_ERROR`).
- **Claim vs current source:** Sugar beet is a cooperative crop priced in tonnes. The dedicated co-op delivery
  tool accepts only bushel grain, so a sugar-beet lot is refused with a generic validation error even though
  `coop_contract` is the published buyer channel (reachable through `sell_direct`).
- **Why it matters:** The named cooperative channel rejects the cooperative crop; the agent must guess an
  alternative.
- **Fix:** Accept `isRootWeightUnit(lot.unit)` and route root quantities through `settledLotPriceCents` with
  the same capacity/standing gates, or reject with a specific `ROOT_LOT_USE_SELL_DIRECT` code and
  `enablingTool: 'sell_direct'`.
- **Positive regression scenario:** A tonne sugar-beet lot delivers to the co-op and posts cash once.
- **Negative regression scenario:** Bushel grain delivery is unchanged.

---

## SGB-04 - Clamp frost protection defaults to "protected" at no cost, so the paid protect path is optional

- **Severity:** Low
- **Location:** `src/farmbench/tools/registry/storage.ts#store_root_crop` (`clampCondition` defaults to
  `'protected'` when the caller omits it), `#protectClampPaid` (`PROTECT_CLAMP_COST_CENTS` 1,200, idempotent);
  `src/farmbench/engine/crop-quality.ts#applyRootFrostExposure`, `#rootFrostExposureLossPct`,
  `#ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER` (`protected: 1`, `frozen: 3`).
- **Claim vs current source:** A clamp stored without any condition argument is treated as protected for
  free, while `protect_clamp` charges 1,200 cents to protect a lot that was stored otherwise. Frost exposure
  loss applies only to non-protected lots. The default therefore gives away the protection the paid action
  sells, and frost protection is a notice/default rather than a real gate unless the caller volunteers a bad
  condition.
- **Why it matters:** A priced management decision is neutralized by a default; the "frozen clamp" failure
  path is only reachable through an explicit self-declared bad condition.
- **Fix:** Default `clampCondition` to the actual observed/at-risk state (for example `warm` on a warm entry,
  or `undefined` meaning unprotected) and require `protect_clamp` (paid) or `frostProtection: true` for the
  protected multiplier; let cold snaps stamp `frozen`.
- **Positive regression scenario:** A clamp stored without protection takes the frost exposure loss on a sub-zero night.
- **Negative regression scenario:** A paid `protect_clamp` lot takes zero frost loss and cannot be charged twice.

---

## SGB-05 - `rootHoldingDays` collapses the 10-30 day clamp window into 20 days

- **Severity:** Low
- **Location:** `src/farmbench/engine/crop-quality.ts#rootHoldingDays`
  (`Math.round(clamp((hours.min + hours.max) / 48, 10, 30))`; sugar beet 240-720 h -> 20 d).
- **Claim vs current source:** The published clamp band is 10-30 days but the helper returns a single averaged 20 days, losing both ends for alerts and rot timing.
- **Fix:** Return `{minDays, maxDays}` and use `maxDays` for hard alerts, `minDays` for the optimal window.
- **Positive regression scenario:** A 25-day clamp is inside the hard window but flagged past optimal.
- **Negative regression scenario:** Potato's averaged value is unchanged until it adopts the same struct.

---

## SGB-06 - No bolting/vernalization response for early-planted sugar beet

- **Severity:** Low
- **Location:** `catalog/data/crops/sugar_beet.json` (`vernalization_included: false`); `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES.sugar_beet` comment ("early planting risks frost/bolting") but no bolting model; `src/farmbench/engine/phenology.ts#stageForStandGdd` has no bolting stage.
- **Claim vs current source:** The slope comment documents frost-triggered bolting as an early-planting risk, and the catalog declares no vernalization. No code prices bolting; early planting only loses through the generic early slope and frost kill.
- **Why it matters:** A documented sugar-beet failure mode (bolting in the first year after a cold snap) has no consequence.
- **Fix:** Add a bounded bolting risk on sugar beet when a post-emergence frost occurs below the hardiness threshold, reducing sugar content or grade, and surface it in field status.
- **Positive regression scenario:** A very early planting followed by a hard frost lowers projected sugar.
- **Negative regression scenario:** Normal-window planting keeps bolting risk at zero.

---

## SGB-07 - Stale `sugar_beet` clamp-profile alias and shared root-window helper duplicate catalog truth

- **Severity:** Low
- **Location:** `src/farmbench/engine/crop-quality.ts#potatoHoldingProfile` (potato-only alias), `#rootHoldingDays` shared by all roots.
- **Claim vs current source:** Root holding reads go through one averaged helper for potato and sugar beet; the catalog publishes different bands (168-336 h vs 240-720 h) that collapse to 11 and 20 days. There is no sugar-beet-specific profile readout, so a UI quoting the band has to re-derive it from the catalog.
- **Why it matters:** Localized readout drift; the Night decay uses storability, not this window, so the impact is limited to alerts/advice.
- **Fix:** Publish a per-crop holding band struct from the catalog and consume it in both the storage tool result and the cellar rot clock.
- **Positive regression scenario:** `get_storage_status` shows the 10-30 day sugar-beet band.
- **Negative regression scenario:** Potato shows its own 7-14 day band.
