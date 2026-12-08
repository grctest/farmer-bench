# Sugar beet findings and fixes

Severity-ranked. Source-verified against the current tree; no runtime probe. The prompt's own IDs are preserved: **SB-01** is the value-factor cap caveat, **SB-02** was resolved (doc drift) and is not re-reported.

---

## SB-01 - A persisted value factor above 1 cannot lift cash

- **Severity:** High
- **Location:** `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (682-690, the `stateFactor > 1` branch); `src/farmbench/engine/harvest.ts#harvestToInventory` (stores `valueCents`, not `settledValueFactor`); `src/farmbench/engine/crop-completion-harvest.ts:1254,1358`; `src/farmbench/tools/registry/markets-specialty.ts:1285-1291`.
- **Claim vs current source:** The prompt says the 0.75-1.2 value factor must really move cash. Current source resolves payable as `min(settledValueCentsPerUnit, gradeAdjustedMarketPriceCents)`. The only branch allowing more than the market quote needs `stateDerivedValueFactor === true` **and** `settledValueFactor > 1`. No lot ever carries `settledValueFactor`: harvest stores only `valueCents`/`valueCentsPerUnit`, and `lotQualityPricingInputs` does not pass it. So a high-sugar, low-tare sugar-beet lot (factor up to 1.2) settles at the coop quote, identical to an average lot.
- **Why it matters:** The headline sugar-beet quality incentive is economically dead on the upside; premium beets are underpaid, and the paper contract gross overstates realised revenue for good lots. Downside (factor < 1) still applies because the lot value is the lower side of `min`.
- **Exact fix:** Either (a) persist `settledValueFactor` on the lot at harvest (`harvestToInventory` input + lot field, set from `settledValueFactor` at `crop-completion-harvest.ts:1358`) and include it in `lotQualityPricingInputs`; or (b) in `settledLotPriceCents`, when `stateDerivedValueFactor === true`, derive the factor from `settledValueCentsPerUnit / basePrice` instead of the missing `settledValueFactor`. Keep `Math.min(..., 1.2)` so it cannot mint beyond the published band.
- **Positive regression:** a sugar-beet lot with sugar 20%, tare 5% (factor ~1.1) sold through the `coop_contract` channel posts about 10% more cash than a 16.5%/6% lot at the same quote.
- **Negative regression:** a lot with factor 0.75 still posts less than the quote, and a caller-supplied `settledValueFactor: 5` is ignored/capped to 1.2.
- Re-verified: `market-sale-paths.ts:682-690` (`stateFactor` branch), `crop-completion-harvest.ts:1254,1358` (factor computed but only `valueCentsPerUnit` is stored), `market-sale-paths.ts:182-229` (`lotQualityPricingInputs` never returns `settledValueFactor`) (source-verified).

---

## SBT-02 - `deliver_to_coop` refuses tonne root lots (shared with potato)

- **Severity:** Medium
- **Location:** `src/farmbench/tools/registry/community.ts:513-518` (`if (lot.unit !== 'bu') return VALIDATION_ERROR`) (was cited as 508-516; line drift corrected in the enhancement pass).
- **Claim vs current source:** The prompt casts sugar beet as delivered to the cooperative. The dedicated `deliver_to_coop` tool accepts only bushel grain; a sugar-beet lot is `t` (and potato `cwt`), so it is rejected. The `coop_contract` market channel does include sugar beet and is sold through `sell_direct`, so a marketing path exists, but the named co-op delivery tool is unusable for the entity.
- **Why it matters:** Inconsistent agent surface: the obvious "deliver to co-op" action fails with a generic `VALIDATION_ERROR`, pushing the agent to discover `sell_direct`.
- **Exact fix:** Accept `isRootWeightUnit(lot.unit)` in `deliver_to_coop` and settle root quantities through `settledLotPriceCents` with the same capacity/standing gates; or return a specific `ROOT_LOT_USE_SELL_DIRECT` code with `enablingTool: 'sell_direct'`.
- **Positive regression:** a `t` sugar-beet lot delivers to the co-op and posts cash once.
- **Negative regression:** a bushel grain lot still settles exactly as before.
- Re-verified: `community.ts:513-518` rejects `lot.unit !== 'bu'`; no root-weight branch exists in `deliver_to_coop` (source-verified).

---

## SBT-03 - Market quote unit defaults to `bu` for sugar beet while lots are tonnes

- **Severity:** Medium
- **Location:** `src/farmbench/engine/markets.ts:246` (`DEFAULT_MARKET_PRICE_UNIT = 'bu'`), `:249-258` (`MARKET_PRICE_UNITS` has no sugar_beet), `:344` (default profile `basePriceCents: 600`).
- **Claim vs current source:** Sugar-beet lots are tonnes (`sugar_beet.json:59-62`, `yieldUnit 't'`), but `marketPriceUnit('sugar_beet')` returns `bu`. The documented fallback profile price is 600 c, while the catalog contract is 4,800 c/t. When the runner seeds catalog base prices the price becomes 4,800, but the unit stays `bu` and the default profile stays 600.
- **Why it matters:** Any consumer that compares a lot's unit to the quote unit (`marketPriceForLot`, `marketLotUnitMatches`, `counterpartySalePriceCents` with `expectedUnit`) zeroes a sugar-beet quote. Today no channel declares a unit for sugar beet so sales are not blocked, but the configuration is internally inconsistent and fragile; the 600 default could underprice in a run that does not seed catalog prices.
- **Exact fix:** Add `sugar_beet: 't'` (and `potato: 'cwt'`) to `MARKET_PRICE_UNITS`, and set the sugar-beet default profile to the catalog 4,800 (or derive all profiles from catalog base prices).
- **Positive regression:** `marketPriceUnit('sugar_beet') === 't'` and `marketPriceForLot` returns 4,800 for a tonne lot.
- **Negative regression:** grain units stay `bu` and flower units stay `bunch`.
- Re-verified: `markets.ts:246` (`DEFAULT_MARKET_PRICE_UNIT = 'bu'`), `:254-257` (`MARKET_PRICE_UNITS` has only the two flower ids), `:266-278` (`marketPriceUnit` fallback chain), `:343-347` (`sugar_beet` profile `basePriceCents: 600`, no `unit`) (source-verified).

---

## SBT-05 - Clamp sucrose/tare decay ignores harvest storability

- **Severity:** Low
- **Location:** `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` (sugar branch `1540-1573`); `#sugarBeetStorability` (`544-568`).
- **Claim vs current source:** The prompt asks that `sugarBeetStorability`/`rootHoldingDays` define a real clamp clock and that rot degrade sugar and raise tare. `sugarBeetStorability` computes a 0.55-0.95 storability from sugar/tare/water/delay, but the nightly sugar decay (`- days*0.015*clampMultiplier`) and tare rise (`+ days*0.01*clampMultiplier`) use a fixed rate and only the clamp-condition multiplier. `storability` is consumed only by the quantity-loss path (`idealMonthlyLoss`). A low-storability lot loses tonnes faster but not sugar faster.
- **Why it matters:** Partial mechanic: one of the two advertised decay channels is not tied to the computed quality record, so a poor-quality lot held in a protected clamp can keep a higher sugar percentage than its storability implies.
- **Exact fix:** Scale the decay rate by storability, e.g. `rate = 0.015 * clampMultiplier * (1 + (1 - storability))`, keeping the published band clamp on sugar/tare.
- **Positive regression:** two lots with the same clamp condition but storability 0.6 vs 0.9 show a visibly faster sugar decline for the 0.6 lot.
- **Negative regression:** a sound lot in a protected clamp keeps the current rate.
- Re-verified: `crop-quality.ts:544-568` (`sugarBeetStorability`), `:1414-1418` (`idealMonthlyLoss` reads `quality.storability`), `:1548-1557` (sucrose/tare decay reads only `days*rate*clampMultiplier`) (source-verified).

---

## SBT-04 - No sugar-beet entry in `SPECIALTY_PROGRAMME_TERMS`

- **Severity:** Low
- **Location:** `src/farmbench/engine/specialty-contracts.ts:684+` (`SPECIALTY_PROGRAMME_TERMS` - `ip_corn`, `ip_soybean`, `malting_barley`, `high_oleic_soybean`, `food_grade_oats`, `ware_potato`, `premium_alfalfa`, flower programme; no `sugar_beet`).
- **Claim vs current source:** The prompt describes a cooperative contract with stewardship records. There is a `coop_contract` market channel and cooperative finance, but no sugar-beet programme terms/document list analogous to `ware_potato`, so there is no sugar-beet-specific paperwork gate or premium text.
- **Why it matters:** Documentation/coverage gap; the entity's contract is generic. It does not block sale.
- **Exact fix:** Add a `sugar_beet` (or `sugar_coop`) terms record with documents (grade certificate, tare/sugar test, delivery booking) and premium/traps text, or document in `lat.md` that sugar beet intentionally uses the generic coop channel.
- **Positive regression:** `get_specialty_terms` returns sugar-beet obligations.
- **Negative regression:** other programmes are unchanged.
- Re-verified: `specialty-contracts.ts:684` (`SPECIALTY_PROGRAMME_TERMS`); no `sugar_beet` row (grep over the file finds none; `ware_potato` is at `:951`) (source-verified).

---

## Items checked and found resolved (not re-reported)

- SB-02: `rootHoldingWindowStatus`/`harvestQualityOverlay` are public and live; `postharvestProduceGrade` is an exported grading authority.
- Caller-controlled sale pricing is blocked by `settledLotPriceCents`.
- Crop-scoped `beet_defoliator_lifter` and the mandatory plow are enforced through `headerCoversCrop` and the plow markers.

---

## Enhancement pass summary

Re-derived against the current tree with read/grep only (no runtime probe; see `verification.md`).

| ID | Severity | Disposition | Basis |
|---|---|---|---|
| SB-01 | High | Confirmed | `market-sale-paths.ts:682-690`; `crop-completion-harvest.ts:1254,1358`; `lotQualityPricingInputs` omits the factor |
| SBT-02 | Medium | Confirmed (location corrected) | `community.ts:513-518` (was 508-516) |
| SBT-03 | Medium | Confirmed | `markets.ts:246,254-257,266-278,343-347` |
| SBT-05 | Low | Confirmed | `crop-quality.ts:544-568,1414-1418,1548-1557` |
| SBT-04 | Low | Confirmed | `specialty-contracts.ts:684`; no `sugar_beet` row |

Counts: 5 confirmed / 0 corrected / 0 invalidated / 0 new. Proposed fixes were re-read and none regresses another consumer: SB-01's fix touches the shared `settledLotPriceCents` (also used by potato, flowers, animals, leases) but keeps the published 1.2 cap and only reads state-derived data; SBT-03's fix is confined to the `sugar_beet`/`potato` map rows and their profiles.
