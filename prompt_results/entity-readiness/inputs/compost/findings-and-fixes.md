# Findings and fixes: `compost`

Counts: **Critical 0 · High 0 · Medium 3 · Low 4**.
All findings are source-verified. Runtime behaviour is **not re-probed**.

---

## C-1 (Medium) Application tool bypasses the purchase/inventory stage

- **Evidence class:** source-verified.
- **Where:** [[../../../src/farmbench/tools/registry/soil-amendments.ts]]:34-39 calls `applySoilAmendment(state, fieldId, amendmentId, clock)` with no `requireInventory`/`inventoryLotId`; [[../../../src/farmbench/engine/soil-amendments.ts]]:279-300 charges cash when no valued lot is found.
- **Why it matters:** an agent can apply compost it never bought, so the purchase and inventory gates are optional. Worse, if a lot covers less than `field.acres`, `consumed` is `null`, the full cash price is charged, and the lot is stranded (soil-amendments.ts:154, 285-289).
- **Exact fix:** require inventory (pass `requireInventory: true`), or accept an explicit `inventoryLotId` and charge cash only when the caller chooses the cash path; when a partial lot exists, consume it and charge only the shortfall.
- **Positive regression:** no compost lot → `MISSING_INVENTORY`; a 5-acre lot applying to 8 acres → consumes 5 and charges cash for 3.
- **Negative regression:** a full 8-acre lot → consumes inventory and posts no cash.

## C-6 (Medium) Economics not evidenced

- **Evidence class:** source-verified (absence).
- **Where:** provisional profile magnitudes ([[../../../lat.md/crops.md]]:81); no committed compost benchmark.
- **Why it matters:** 4,200 ¢/acre cannot be shown to pay back (see stage 8 arithmetic), and one seed would not establish it.
- **Exact fix:** add a committed fixed-seed compost-vs-control benchmark with a published band, or mark the entity non-evaluable economically.
- **Positive regression:** committed report reproduces net return for seed 42.
- **Negative regression:** the untreated control returns less by the documented margin.

## C-7 (Medium) No hand-written schema or required-args contract for `apply_soil_amendment`

- **Evidence class:** source-verified (structural).
- **Where:** the tool definition has no `inputSchema` ([[../../../src/farmbench/tools/registry/soil-amendments.ts]]:20-44) and is absent from `REQUIRED_TOOL_ARGS` ([[../../../src/farmbench/tools/registry.ts]]:276-298), so it falls back to `fallbackInputSchema` (registry.ts:259-273).
- **Why it matters:** the provider-visible argument surface is only as complete as the generated table; a missing `amendmentId` alias would make the tool unusable while it still advertises success. The exact key set could not be enumerated from the minified JSON.
- **Exact fix:** add a hand-written closed schema with `fieldId|field_id`, `amendmentId|amendment_id` and add the required-args groups.
- **Positive regression:** an empty call → `VALIDATION_ERROR` naming the missing field, not `UNKNOWN_FIELD` with an empty id.
- **Negative regression:** a valid call with snake_case aliases → `OK`.

## C-2 (Low) "Catalog SKU never consumes inventory" is not reproducible

- **Evidence class:** source-verified.
- **Where:** `consumeAmendmentInventory` consumes `acre` lots and pro-rates value ([[../../../src/farmbench/engine/soil-amendments.ts]]:113-155); `applySoilAmendment` uses it when the lot value is positive (279-289).
- **Why it matters:** the prior caveat would otherwise be re-reported as open.
- **Exact fix:** none; retire the caveat after C-1 makes consumption mandatory.
- **Positive regression:** buying then applying consumes the lot and posts no extra cash.
- **Negative regression:** applying with no lot charges cash (until C-1 is fixed).

## C-3 (Low) "No application-window gate" is not reproducible

- **Evidence class:** source-verified.
- **Where:** `AMENDMENT_OUT_OF_WINDOW_STAGES` and `amendmentApplicationInWindow` ([[../../../src/farmbench/engine/soil-amendments.ts]]:102-111, 235-237).
- **Why it matters:** the gate exists; only a calendar/expiry window is absent.
- **Exact fix:** none required; optionally add a calendar window.
- **Positive regression:** applying at grain fill → `OUT_OF_WINDOW`.
- **Negative regression:** applying pre-plant → accepted.

## C-4 (Low) Duplicated compost price authority

- **Evidence class:** source-verified.
- **Where:** `AMENDMENT_PROFILES.compost.costCentsPerAcre` 4200 ([[../../../src/farmbench/engine/soil-amendments.ts]]:32) versus catalog `base_price` 4200 ([[../../../src/farmbench/catalog/data/products/soil_amendment.json]]:25); the charge uses the catalog (soil-amendments.ts:239-245, 276-278).
- **Why it matters:** the profile constant can drift silently.
- **Exact fix:** remove `costCentsPerAcre` from the profile or derive the profile from the catalog.
- **Positive regression:** changing the catalog price changes the charge.
- **Negative regression:** the reported profile price equals the catalog price.

## C-5 (Low) Amendment window is inclusive at the end

- **Evidence class:** source-verified.
- **Where:** `isActiveAmendment` uses `now <= amendmentEndOrdinal` ([[../../../src/farmbench/engine/soil-amendments.ts]]:200-209); the N credit stops only when `now > end` ([[../../../src/farmbench/engine/crop-nutrients.ts]]:54-56).
- **Why it matters:** the credit runs one tick past the authored duration, and the total can exceed the published 18 kg/ha by one tick's share.
- **Exact fix:** use `now < end` consistently, or document the inclusive convention.
- **Positive regression:** total credited N over the window equals exactly 18 kg/ha.
- **Negative regression:** a record at the boundary is still active on its final tick under the chosen convention.
