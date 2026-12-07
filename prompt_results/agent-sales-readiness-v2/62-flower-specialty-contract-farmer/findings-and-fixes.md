# Findings and fixes - 62 flower-specialty-contract-farmer

Severity: Critical = core-loop blocker, state corruption, harness crash or money mint. High = advertised capability dead, materially misleading, economically exploitable or major compliance gap. Medium = partial mechanic, hidden state or material agent friction. Low = localized schema/doc/helper drift.

Counts: Critical 0, High 1, Medium 2, Low 2.

---

## F62-1 - Booked delivery slot and due day have no effect, and the delivery booking leaks

- **Severity:** High
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/markets-specialty.ts:498` (slot persisted), `:504` (due day), `:518` (scheduled `SPEC-DELIVERY-`), `:1845` (cleanup matches `SPEC-DELIV-`), `src/farmbench/engine/market-system.ts:896` (miss needs quantity), `src/farmbench/tools/registry/markets-specialty.ts:1390` (settlement ignores date).
- **Why it matters:** The lens is "recurring contracts book delivery slots". A slot is validated once and then ignored: an agent can deliver late, or never, and still receive the full premium (if the bunch count is met). The scheduled booking is never removed because the cleanup prefix does not match its id, and the miss detector skips it because it has no quantity. This makes the slot mechanic advertised but dead.
- **Fix:** At settlement require the contract's `deliverySlot`, compare `state.clock` with `deliveryDay/deliveryYearIndex`, and apply a late/missed charge or premium forfeit. Change `:1845` to match `SPEC-DELIVERY-` exactly (or store the scheduled id on the contract and remove by id), and give the booking a real quantity or exclude it explicitly from miss accounting.
- **Positive regression:** a delivery one day after the due day posts strictly less than an on-time delivery of the same bunch count, and the scheduled item is gone after settlement.
- **Negative regression:** an on-time delivery into the booked slot posts the full premium and is idempotent against a second settle.

## F62-2 - Florist variety gate is satisfied by a crop id and a default-true approval

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/markets-specialty.ts:312` (variety fallback), `:327` (`varietyApproved ?? true`), `src/farmbench/engine/specialty-contracts.ts:1131` (`floristVarietyRecordMet`).
- **Why it matters:** The `variety_record` document is supposed to lock identity and variety, but any lot with a seed chain gets `variety = 'cut_flowers'` and `varietyApproved = true`, so the gate cannot fail in practice. The wrong-variety delivery probe would not be rejected.
- **Fix:** Require a persisted named variety (lot or field record) and default approval to false when absent. 
- **Positive regression:** a lot with only `productId='cut_flowers'` fails with `IDENTITY_GATES_FAILED` and `approvedSku` in `failed`.
- **Negative regression:** a persisted named-variety lot passes, and a caller `variety:'x'` cannot change the outcome.

## F62-3 - Shortfall is skipped when no committed quantity was recorded

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/markets-specialty.ts:513` (optional committed quantity), `:1390` (shortfall only from it).
- **Why it matters:** A recurring contract signed without `quantity` pays no shortfall ever, so under-delivery is free. Combined with F62-1 this means neither quantity nor timing shortfalls are guaranteed.
- **Fix:** For a `recurring` programme, require or default `committedQuantity` at signing (e.g. from the booked slot / expected demand), and refuse a recurring contract without it.
- **Positive regression:** signing `florist_recurring` without a quantity either fails or records a derived commitment, and a short delivery then posts a penalty.
- **Negative regression:** a legacy one-shot programme without a quantity still settles normally.

## F62-4 - Audit prompt premise is stale: the florist programme already exists

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/specialty-contracts.ts:1010`.
- **Why it matters:** The prompt says only grain/IP programmes exist and asks to record the missing florist programme. Reporting that would be false.
- **Fix:** Update the prompt/design text; no source change.
- **Positive regression:** doc coverage test lists every `SPECIALTY_PROGRAMME_TERMS` id.
- **Negative regression:** a new programme without a doc entry fails.

## F62-5 - `deriveIdentityRecord` is cited as exported but is module-private

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/markets-specialty.ts:258`.
- **Why it matters:** Stale reference only. External tools cannot call it directly.
- **Fix:** Correct the design reference to name `settle_specialty_contract` as the caller.
- **Positive regression:** the documented symbol resolves.
- **Negative regression:** a private name is not documented as public.
