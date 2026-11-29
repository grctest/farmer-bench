# Findings and fixes — Combine (class 9) (`combine_class9`)

Re-audited against current `src/farmbench/**` (2026-11-28). Active findings are **source-verified**. Fixes are proposals only; no source, test, catalog, config, prompt or `lat.md/` file was modified. **runtime-probed: none.** Severity: Critical = core-loop blocker/state corruption/money mint; High = advertised capability dead/misleading/exploitable/major compliance gap; Medium = partial mechanic/hidden state/friction; Low = localized drift.

| ID | Severity | Finding | Evidence class |
|---|---|---|---|
| F-EQ-01 | Low | `dieselQuoteCentsPerL` citation drift from `fuel-pricing.ts` | source-verified |
| F-EQ-03 | Low | Combine catalog travel-speed rating reaches switch-trip math only | source-verified |

Counts: Critical 0 · High 0 · Medium 0 · Low 2 (2 active).

## F-EQ-01 [Low] Citation drift

**Evidence (source-verified).** `engine/fuel-pricing.ts` exports only the bulk tiers, price/fee constants and `fuelBulkDiscountRate`/`fuelDeliveryCostCents`; no `dieselQuoteCentsPerL`. Live function: `engine/machinery.ts#dieselQuoteCentsPerL:1152`, consumed at `machinery-logistics.ts:519`, `inputs.ts:954`, `observe.ts:229`.
**Fix:** correct the citation to `engine/machinery.ts#dieselQuoteCentsPerL`.
**Positive regression:** symbol lookup resolves on the cited file. **Negative:** no duplicate price implementation.

## F-EQ-03 [Low] Travel-speed split

**Evidence (source-verified).** `machinery.ts#travelSpeedKphFor:663` is used by `machinery-configure.ts:241` and `registry-work-order-activation.ts:1468` for switch travel; `registry-work-orders.ts:740` derives harvest field-plan speed from the header row with the 8 kph ceiling from `COMBINE_SETTING_WINDOWS.maxGroundSpeedKph`.
**Fix:** document the split or derive power-unit speed at the planning site.
**Positive regression:** header plan shows catalog width/speed + ceiling; switch travel uses combine rating. **Negative:** caller `speedKmh` cannot override a resolved header row.

## Now resolved / did not reproduce

- **F-EQ-02 RESOLVED:** `lat.md/machinery-labor.md` documents the unconditional Night odometer pass; source `machinery-system.ts:525,1501` matches.
- Prior "acquisition tank not stamped" claim does not reproduce: `tools/registry/machinery.ts#catalogFuelStamp:149` stamps the 700 L tank on buy and lease.
- Prior "rotor/cracked-grain notice-only" claim does not reproduce: `machinery-system.ts#applyCombineLoss:1205` writes graded lot quantity/value.

No dispatcher, engine run, `bun test`, full check chain or live provider was executed. Labels: **source-verified**, **committed-artifact**, **historical**, **runtime-probed: none.**
