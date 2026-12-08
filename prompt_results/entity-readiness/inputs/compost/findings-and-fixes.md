# Findings and fixes: `compost`

Counts: **Critical 0 · High 0 · Medium 3 · Low 4**.
All findings are source-verified. Runtime behaviour is **not re-probed**.

---

## C-1 (Medium) Application tool bypasses the purchase/inventory stage

- **Evidence class:** source-verified.
- **Where:** [[../../../src/farmbench/tools/registry/soil-amendments.ts]]:34-39 calls `applySoilAmendment(state, fieldId, amendmentId, clock)` with no `requireInventory`/`inventoryLotId`; [[../../../src/farmbench/engine/soil-amendments.ts]]:279-300 charges cash when no valued lot is found.
- **Re-verified:** the handler still passes no options (`registry/soil-amendments.ts:34-39`); a full-coverage lot is consumed (`soil-amendments.ts:279-292`), a partial lot is not (`:154`), and `MISSING_INVENTORY` (`:290-292`) stays unreachable from the public tool. (source-verified)
- **Why it matters:** an agent can apply compost it never bought, so the purchase and inventory gates are optional. Worse, if a lot covers less than `field.acres`, `consumed` is `null`, the full cash price is charged, and the lot is stranded (soil-amendments.ts:154, 285-289).
- **Exact fix:** require inventory (pass `requireInventory: true`), or accept an explicit `inventoryLotId` and charge cash only when the caller chooses the cash path; when a partial lot exists, consume it and charge only the shortfall.
- **Positive regression:** no compost lot → `MISSING_INVENTORY`; a 5-acre lot applying to 8 acres → consumes 5 and charges cash for 3.
- **Negative regression:** a full 8-acre lot → consumes inventory and posts no cash.

## C-6 (Medium) Economics not evidenced

- **Evidence class:** source-verified (absence).
- **Where:** provisional profile magnitudes ([[../../../lat.md/crops.md]]:81); no committed compost benchmark.
- **Re-verified:** no committed compost-response benchmark was found; the profile's efficacy band is declared provisional at [[../../../src/farmbench/engine/soil-amendments.ts]]:26-27 (the `lat.md/crops.md:81` overview describes the profiles but does not label the magnitudes). (source-verified absence)
- **Why it matters:** 4,200 ¢/acre cannot be shown to pay back (see stage 8 arithmetic), and one seed would not establish it.
- **Exact fix:** add a committed fixed-seed compost-vs-control benchmark with a published band, or mark the entity non-evaluable economically.
- **Positive regression:** committed report reproduces net return for seed 42.
- **Negative regression:** the untreated control returns less by the documented margin.

## C-7 (Medium) No hand-written schema or required-args contract for `apply_soil_amendment`

- **Evidence class:** source-verified (structural).
- **Where:** the tool definition has no `inputSchema` ([[../../../src/farmbench/tools/registry/soil-amendments.ts]]:20-44) and is absent from `REQUIRED_TOOL_ARGS` ([[../../../src/farmbench/tools/registry.ts]]:276-298), so it falls back to `fallbackInputSchema` (registry.ts:259-273).
- **Why it matters:** the provider-visible argument surface is only as complete as the generated table; a missing `amendmentId` alias would make the tool unusable while it still advertises success. The exact key set could not be enumerated from the minified JSON.
- **Re-verified:** the tool object still has no `inputSchema` (`registry/soil-amendments.ts:17-45`), `apply_soil_amendment` is still absent from `REQUIRED_TOOL_ARGS` (`registry.ts:276-390`), and the fallback schema remains the dispatch-only path (`registry.ts:259-273`). (source-verified)
- **Exact fix:** add a hand-written closed schema with `fieldId|field_id`, `amendmentId|amendment_id` and add the required-args groups.
- **Positive regression:** an empty call → `VALIDATION_ERROR` naming the missing field, not `UNKNOWN_FIELD` with an empty id.
- **Negative regression:** a valid call with snake_case aliases → `OK`.

## C-2 (Low) "Catalog SKU never consumes inventory" is not reproducible

- **Evidence class:** source-verified.
- **Where:** `consumeAmendmentInventory` consumes `acre` lots and pro-rates value ([[../../../src/farmbench/engine/soil-amendments.ts]]:113-155); `applySoilAmendment` uses it when the lot value is positive (279-289).
- **Why it matters:** the prior caveat would otherwise be re-reported as open.
- **Re-verified:** `consumeAmendmentInventory` still matches `productId` + `acre`, pro-rates value and requires full coverage (`soil-amendments.ts:113-155`); `applySoilAmendment` still accepts it when `valueCents > 0` (`:279-289`). The claim remains **not reproducible**. (source-verified)
- **Exact fix:** none; retire the caveat after C-1 makes consumption mandatory.
- **Positive regression:** buying then applying consumes the lot and posts no extra cash.
- **Negative regression:** applying with no lot charges cash (until C-1 is fixed).

## C-3 (Low) "No application-window gate" is not reproducible

- **Evidence class:** source-verified.
- **Where:** `AMENDMENT_OUT_OF_WINDOW_STAGES` and `amendmentApplicationInWindow` ([[../../../src/farmbench/engine/soil-amendments.ts]]:102-111, 235-237).
- **Why it matters:** the gate exists; only a calendar/expiry window is absent.
- **Re-verified:** `AMENDMENT_OUT_OF_WINDOW_STAGES` and the `OUT_OF_WINDOW` return are unchanged (`soil-amendments.ts:102-111`, `:235-237`). (source-verified)
- **Exact fix:** none required; optionally add a calendar window.
- **Positive regression:** applying at grain fill → `OUT_OF_WINDOW`.
- **Negative regression:** applying pre-plant → accepted.

## C-4 (Low) Duplicated compost price authority

- **Evidence class:** source-verified.
- **Where:** `AMENDMENT_PROFILES.compost.costCentsPerAcre` 4200 ([[../../../src/farmbench/engine/soil-amendments.ts]]:32) versus catalog `base_price` 4200 ([[../../../src/farmbench/catalog/data/products/soil_amendment.json]]:25); the charge uses the catalog (soil-amendments.ts:239-245, 276-278).
- **Why it matters:** the profile constant can drift silently.
- **Re-verified:** the profile literal at `soil-amendments.ts:32` still has no reader; the charge still comes from the catalog (`:91-100`, `:239-245`, `:276-278`). (source-verified)
- **Exact fix:** remove `costCentsPerAcre` from the profile or derive the profile from the catalog.
- **Positive regression:** changing the catalog price changes the charge.
- **Negative regression:** the reported profile price equals the catalog price.

## C-5 (Low, number corrected) Amendment window is inclusive at the end

- **Evidence class:** source-verified.
- **Where:** `isActiveAmendment` uses `now <= amendmentEndOrdinal` ([[../../../src/farmbench/engine/soil-amendments.ts]]:200-209); the N credit stops only when `now > end` ([[../../../src/farmbench/engine/crop-nutrients.ts]]:54-56).
- **Why it matters:** the credit runs one extra **day** past the authored duration, not one tick: the agronomy pass applies `amendmentNitrogenCreditPerTick` every tick (`agronomy.ts:1363`) and a day has 4 ticks (`crop-nutrients.ts:35`, `TICKS_PER_DAY`). The credited total can therefore exceed the published 18 kg/ha by `4 / (durationDays × 4)` = 1/365 of the credit (≈0.05 kg/ha for compost), not by a single tick's share.
- **Exact fix:** use `now < end` consistently, or document the inclusive convention.
- **Positive regression:** total credited N over the window equals exactly 18 kg/ha.
- **Negative regression:** a record at the boundary is still active on its final tick under the chosen convention.

## Enhancement pass summary

Fix assessments: C-1 is **valid as written** and is the canonical fix for the shared `applySoilAmendment` handler - it **collides with biochar NEW-01, biologicals NEW-01 and compost-windrow**, so implement it once with contract tests for all four amendment ids. C-6 (benchmark), C-7 (schema + required args), C-4 (remove dead price) and C-5 (`now < end`) are **valid as written**. C-2 and C-3 carry no fix (retire the stale caveats).

| ID | Disposition |
|---|---|
| C-1 | Confirmed (partial-lot and no-requireInventory behaviour re-verified) |
| C-6 | Corrected (secondary citation) — substance confirmed; provisional-band citation moved from `lat.md/crops.md:81` to `soil-amendments.ts:26-27` |
| C-7 | Confirmed (no `inputSchema`, absent from `REQUIRED_TOOL_ARGS`) |
| C-2 | Confirmed as "not reproducible" |
| C-3 | Confirmed as "not reproducible" |
| C-4 | Confirmed |
| C-5 | Corrected — excess is one day (4 ticks), not one tick |

Counts: **5 confirmed · 2 corrected · 0 invalidated · 0 new**. Evidence classes after the pass: source-verified (all); committed-artifact 0; runtime-probed 0 (runtime not re-probed: seed 42, current ruleset, "standard diversified farm", 365 days).
