# Findings and fixes - 62 flower-specialty-contract-farmer

Severity: Critical = core-loop blocker, state corruption, harness crash or money mint. High = advertised capability dead, materially misleading, economically exploitable or major compliance gap. Medium = partial mechanic, hidden state or material agent friction. Low = localized schema/doc/helper drift.

Counts: Critical 0, High 1, Medium 2, Low 2. Enhancement pass: 5 confirmed, 0 corrected, 0 invalidated, 2 new (1 High, 1 Low) -> totals Critical 0, High 2, Medium 2, Low 3.

---

## F62-1 - Booked delivery slot and due day have no effect, and the delivery booking leaks

- **Severity:** High
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/markets-specialty.ts:498` (slot persisted), `:504` (due day), `:518` (scheduled `SPEC-DELIVERY-`), `:1845` (cleanup matches `SPEC-DELIV-`), `src/farmbench/engine/market-system.ts:896` (miss needs quantity), `src/farmbench/tools/registry/markets-specialty.ts:1390` (settlement ignores date).
- **Why it matters:** The lens is "recurring contracts book delivery slots". A slot is validated once and then ignored: an agent can deliver late, or never, and still receive the full premium (if the bunch count is met). The scheduled booking is never removed because the cleanup prefix does not match its id, and the miss detector skips it because it has no quantity. This makes the slot mechanic advertised but dead.
- **Fix:** At settlement require the contract's `deliverySlot`, compare `state.clock` with `deliveryDay/deliveryYearIndex`, and apply a late/missed charge or premium forfeit. Change `:1845` to match `SPEC-DELIVERY-` exactly (or store the scheduled id on the contract and remove by id), and give the booking a real quantity or exclude it explicitly from miss accounting.
- **Positive regression:** a delivery one day after the due day posts strictly less than an on-time delivery of the same bunch count, and the scheduled item is gone after settlement.
- **Negative regression:** an on-time delivery into the booked slot posts the full premium and is idempotent against a second settle.
- **Re-verified:** `src/farmbench/tools/registry/markets-specialty.ts:498` (slot persisted), `:504-505` (due day), `:518-535` (scheduled `SPEC-DELIVERY-` with `amountCents: null`, no quantity), `:1845` (cleanup prefix `SPEC-DELIV-`), `:1390-1393` (shortfall only from `committedQuantity`); `src/farmbench/engine/market-system.ts:896` (miss detector needs quantity). Source-verified, still true. The only due-day readout is the advisory deadline scanner at `markets-specialty.ts:102-126` (`amountCents: null`), which does not enforce anything.

## F62-2 - Florist variety gate is satisfied by a crop id and a default-true approval

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/markets-specialty.ts:312` (variety fallback), `:327` (`varietyApproved ?? true`), `src/farmbench/engine/specialty-contracts.ts:1131` (`floristVarietyRecordMet`).
- **Why it matters:** The `variety_record` document is supposed to lock identity and variety, but any lot with a seed chain gets `variety = 'cut_flowers'` and `varietyApproved = true`, so the gate cannot fail in practice. The wrong-variety delivery probe would not be rejected.
- **Fix:** Require a persisted named variety (lot or field record) and default approval to false when absent. 
- **Positive regression:** a lot with only `productId='cut_flowers'` fails with `IDENTITY_GATES_FAILED` and `approvedSku` in `failed`.
- **Negative regression:** a persisted named-variety lot passes, and a caller `variety:'x'` cannot change the outcome.
- **Re-verified:** `src/farmbench/tools/registry/markets-specialty.ts:310-312` (variety falls back to seed-lot product id), `:327` (approval defaults true); `src/farmbench/engine/specialty-contracts.ts:1131-1139`, `:1212`. Source-verified, still true. See NEW-01 for the economic consequence.

## F62-3 - Shortfall is skipped when no committed quantity was recorded

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/markets-specialty.ts:513` (optional committed quantity), `:1390` (shortfall only from it).
- **Why it matters:** A recurring contract signed without `quantity` pays no shortfall ever, so under-delivery is free. Combined with F62-1 this means neither quantity nor timing shortfalls are guaranteed.
- **Fix:** For a `recurring` programme, require or default `committedQuantity` at signing (e.g. from the booked slot / expected demand), and refuse a recurring contract without it.
- **Positive regression:** signing `florist_recurring` without a quantity either fails or records a derived commitment, and a short delivery then posts a penalty.
- **Negative regression:** a legacy one-shot programme without a quantity still settles normally.
- **Re-verified:** `src/farmbench/tools/registry/markets-specialty.ts:513-515`, `:1390-1397`; `src/farmbench/engine/specialty-contracts.ts:1106-1123`. Source-verified, still true.

## F62-4 - Audit prompt premise is stale: the florist programme already exists

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/engine/specialty-contracts.ts:1010`.
- **Why it matters:** The prompt says only grain/IP programmes exist and asks to record the missing florist programme. Reporting that would be false.
- **Fix:** Update the prompt/design text; no source change.
- **Positive regression:** doc coverage test lists every `SPECIALTY_PROGRAMME_TERMS` id.
- **Negative regression:** a new programme without a doc entry fails.
- **Re-verified:** `src/farmbench/engine/specialty-contracts.ts:1010-1038` (florist row present). Source-verified, still true.

## F62-5 - `deriveIdentityRecord` is cited as exported but is module-private

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/markets-specialty.ts:258`.
- **Why it matters:** Stale reference only. External tools cannot call it directly.
- **Fix:** Correct the design reference to name `settle_specialty_contract` as the caller.
- **Positive regression:** the documented symbol resolves.
- **Negative regression:** a private name is not documented as public.
- **Re-verified:** `src/farmbench/tools/registry/markets-specialty.ts:258` (module-private `function deriveIdentityRecord`), caller `settle_specialty_contract` at `:1149`. Source-verified, still true.

## New findings (enhancement pass)

## NEW-01 - Programme premium is paid on a sampled identity with no signed contract or filed documents

- **Severity:** High
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/markets-specialty.ts:674-680` (`sample_lot` persists the derived identity on the lot/field), `:1076-1082` (programme resolved from lot identity), `:1154-1158` (`usesPersistedGates` is true from lot identity alone), `:1234` (`passedSpec = usesPersistedGates && gates.allMet`), `:1352-1357` and `:1373-1377` (IP premium paid when `passedSpec`), `:1008-1043` (documents are only checked when a `contractId` is bound).
- **Why it matters:** `sample_lot` is a free tool that writes the identity record, and for the florist programme the only identity gate is the variety gate, which passes on the seed-lot crop id plus default-true approval (F62-2). An agent can therefore sample a lot and settle it with no signed contract and none of the required documents (`grade_certificate`, `delivery_slot`, `cool_holding_log`) while still collecting the 18 c/bunch programme premium. That defeats the "filed terms" and document gates the lens is about.
- **Fix:** Pay a programme premium only when a signed contract is bound (or require the programme documents for identity-only settlement). Persisted identity should be gate evidence, not premium eligibility.
- **Positive regression:** a sampled lot with no bound contract settles at the commodity quote with `ipPremiumCentsPerBu: 0` and a named reason, while a bound contract with all documents filed still pays the premium.
- **Negative regression:** a forged caller programme label cannot create the premium, and a cull lot still cannot settle.

## NEW-02 - Florist grade gate reads `lot.grade` instead of the canonical `persistedFlowerSaleGrade`

- **Severity:** Low
- **Evidence class:** source-verified
- **Location:** `src/farmbench/tools/registry/markets-specialty.ts:1123-1144` versus `src/farmbench/engine/flower-quality.ts:240-255`.
- **Why it matters:** Every other flower sale path resolves the grade through `persistedFlowerSaleGrade` (stamped grade, then the `flowerQuality` snapshot, floored to `cull`). The specialty gate reads `lot.grade` directly, so a lot whose grade exists only in the snapshot is rejected `UNACCEPTED_GRADE` even though the canonical reader would return a valid florist grade. Two readers for the same truth will drift.
- **Fix:** Use `persistedFlowerSaleGrade(lot)` in the florist grade gate (keeping the non-cull requirement).
- **Positive regression:** a snapshot-only `florist_b` lot is accepted; a `cull` lot is rejected.
- **Negative regression:** a caller `grade` argument still cannot change the outcome.

## Enhancement pass summary

- `F62-1` Confirmed (High).
- `F62-2` Confirmed (Medium).
- `F62-3` Confirmed (Medium).
- `F62-4` Confirmed (Low).
- `F62-5` Confirmed (Low).
- `NEW-01` New (High): premium paid without a signed contract or documents after a free `sample_lot`.
- `NEW-02` New (Low): grade gate bypasses the canonical flower grade reader.
- Totals: confirmed 5, corrected 0, invalidated 0, new 2.
