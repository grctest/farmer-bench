# Findings and fixes — Combine (used class 7) (`combine_class7`)

Re-audited against current `src/farmbench/**` (2026-11-28). Active findings are **source-verified**. Fixes are proposals only; no source, test, catalog, config, prompt or `lat.md/` file was modified. **runtime-probed: none.** Severity: Critical = core-loop blocker/state corruption/money mint; High = advertised capability dead/misleading/exploitable/major compliance gap; Medium = partial mechanic/hidden state/friction; Low = localized drift.

| ID | Severity | Finding | Evidence class |
|---|---|---|---|
| F-EQ-01 | Low | `dieselQuoteCentsPerL` citation drift from `fuel-pricing.ts` | source-verified |
| F-EQ-03 | Low | Combine catalog travel-speed rating reaches switch-trip math only | source-verified |

Counts: Critical 0 · High 0 · Medium 0 · Low 2 (2 active).

## F-EQ-01 [Low] Citation drift

**Evidence (source-verified).** `engine/fuel-pricing.ts` exports only `FUEL_BULK_DISCOUNT_TIERS:4`, `DIESEL_PRICE_CENTS_PER_L:10`, `FUEL_DELIVERY_FEE_CENTS_PER_L:12`, `fuelBulkDiscountRate:15`, `fuelDeliveryCostCents:31`; no `dieselQuoteCentsPerL`. The live function is `engine/machinery.ts#dieselQuoteCentsPerL:1152`, consumed at `tools/registry/machinery-logistics.ts:519`, `tools/registry/inputs.ts:954`, `engine/observe.ts:229`.
**Fix:** correct the design-doc/prompt citation to `engine/machinery.ts#dieselQuoteCentsPerL` (single implementation).
**Positive regression:** symbol lookup resolves on the cited file and refuel quotes a state-derived price. **Negative:** no second price implementation or stale citation.

## F-EQ-03 [Low] Travel-speed split

**Evidence (source-verified).** `machinery.ts#travelSpeedKphFor:663` is called by `tools/registry/machinery-configure.ts:241` and `tools/registry-work-order-activation.ts:1468` for switch travel. `tools/registry-work-orders.ts:740` derives harvest field-plan speed from the header row with the 8 kph ceiling from `COMBINE_SETTING_WINDOWS.maxGroundSpeedKph`; the combine's own rating governs switch travel only.
**Fix:** document the split, or derive power-unit speed at the planning site if field plans should use it.
**Positive regression:** header plan shows catalog width/speed + 8 kph ceiling; switch travel shows combine rating. **Negative:** a caller `speedKmh` cannot override a resolved header row; fallback crash-free.

## Now resolved / did not reproduce

- **F-EQ-02 RESOLVED:** `lat.md/machinery-labor.md` documents the unconditional Night odometer pass; source `machinery-system.ts:525,1501` matches.
- Prior "rotor loss / cracked grain / header mismatch are notices only" claim did not reproduce: `machinery-system.ts#applyCombineLoss:1205` (`:1266-1289`) writes graded lot quantity/value; `harvest.ts#headerMismatchOutcome:347` applies the 18% mismatch loss.
- Prior "acquisition tank not stamped" claim does not reproduce for this entity: `tools/registry/machinery.ts#catalogFuelStamp:149` stamps the 500 L tank from the catalog row.

No dispatcher, engine run, `bun test`, full check chain or live model provider was executed. Labels: **source-verified** (direct read of current source), **committed-artifact** (dated `lat.md/` docs), **historical** (stale claim, retained only where re-verified), **runtime-probed: none.**
