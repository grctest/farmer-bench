# Findings and fixes - processing-and-auction-market farmer

Ranked by severity. No source, test, catalog, config or lat.md file was modified.

---

## PA-01 - Low - stale "open" note: `send_to_processing` now reads `herdId`

- **Severity:** Low (documentation drift; the prior Medium is resolved in source).
- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/registry/markets.ts#send_to_processing` (`:1328`, `:1356-1398`).
- **Why:** the implementation note lists PA-01 as still open ("never reads `herdId`, picks the first matching herd"). Current source reads `herdId`, validates it against the herd list, cross-checks species, checks available head, and returns `UNKNOWN_HERD`/`VALIDATION_ERROR`/`INSUFFICIENT_INVENTORY` for a bad id. The first-eligible fallback only applies when no `herdId` is supplied, which the tool description documents.
- **Re-verified:** `markets.ts:1328` reads `herdId`; `:1356-1398` validates id/species/head and returns `UNKNOWN_HERD`/`VALIDATION_ERROR`/`INSUFFICIENT_INVENTORY` (source-verified).
- **Exact fix:** update the note/remediation record to resolved (maintainer; lat.md is read-only in this audit).
- **Positive regression:** `send_to_processing` with `herdId` of the second herd processes that herd.
- **Negative regression:** an unknown `herdId` returns `UNKNOWN_HERD` with no head removal; omitting `herdId` keeps the documented first-eligible behaviour.

---

## PA-W1 - Low - weight advice is advisory only

- **Severity:** Low.
- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/engine/market-rhythm.ts#weightClassAdvice`; `src/farmbench/tools/registry/market-rhythm.ts` (`:181-269`).
- **Why:** the `weight` action returns light/target/heavy advice but no sale, pricing or gate path consumes it. That is acceptable (the prompt allows clearly-advisory), but the persona cannot use it to change a real timing decision.
- **Re-verified:** `market-rhythm.ts:167-182` (pure advice) and `tools/registry/market-rhythm.ts:181-269` (no consumer) (source-verified).
- **Exact fix:** either surface the advice as an observation opportunity tied to the auction/processor tools, or keep it labelled advisory in the result.
- **Positive regression:** a heavy hog returns `advice:'sell'` and no gate is bypassed.
- **Negative regression:** a light animal returns `advice:'wait'` and sale pricing is unchanged.
## Carryover (not re-derived)

The implementation note says PA-02/PA-03 remain Low. They were not independently re-derived in
this audit and are recorded as **historical** leads only, not as confirmed findings.

---

## New findings (enhancement pass)

## NEW-01 - Medium - `send_to_processing` bypasses the cull-lot hold, residue test and welfare-violation record enforced on `processor_delivery`

- **Severity:** Medium (compliance parity gap between two outlets that both remove live head and book a processor receivable).
- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/registry/markets.ts#send_to_processing` (`:1419-1451`, `:1636-1663`, `:1692-1711`) versus `src/farmbench/tools/livestock/registry-livestock-depth.ts#manageLivestockDepth` (`processor_delivery`, `:540-576`, `:728-759`); helpers `livestock-sale-gate.ts#lotFoodSafetyBlock` (`:164-177`), `#livestockResidueTest` (`:185-225`).
- **Why:** both tools sell live animals to the same processor (head removed, processing receivable scheduled), but only `processor_delivery` runs `lotFoodSafetyBlock` on the cull-product lots, runs `livestockResidueTest` (rejecting on `RESIDUE_REJECTED`), and calls `recordWelfareViolation` when transport welfare fails. `send_to_processing` runs the herd sale gate and `processorDeliveryAcceptance` but never inspects the product-lot food-safety state and never records the transport violation. An agent can therefore route the same animals and products through the outlet that skips the checks. The comment on `livestockResidueTest` calls it "one residue/foreign-matter gate for every sale outlet", which current callers do not satisfy.
- **Exact fix:** in `send_to_processing`, before booking the slot, run `lotFoodSafetyBlock` and `livestockResidueTest` exactly as `processor_delivery` does (same `CULL_PRODUCT_BY_SPECIES[herd.speciesId] ?? herd.speciesId` product id and same lot filter), returning the same codes with `enablingTool`; on transport rejection call `recordWelfareViolation(state, herd.id)` before returning. Prefer extracting one shared helper so the two outlets cannot drift again.
- **Positive regression:** mark one cull-product lot contaminated (or force a failing residue draw); both `send_to_processing` and `processor_delivery` return the same hold/rejection code with no head removed and no receivable booked.
- **Negative regression:** a clean herd and clean lots still succeed on both outlets, and a successful delivery books exactly one scheduled receivable and one slot booking.

## NEW-02 - Low - `pickupDay` is unbounded, so `scheduled.dueDay` can exceed 365 and day-of-year consumers silently fail open

- **Severity:** Low (hidden state / stale day-of-year contract; no crash found).
- **Evidence class:** source-verified.
- **File/symbol:** `src/farmbench/tools/registry/markets.ts#send_to_processing` (`:1337-1354`, `:1757-1768`); compare `src/farmbench/engine/livestock-processing.ts#processorPickupFromSale` (`:488-520`); consumer `src/farmbench/tools/registry/foundation.ts#get_herd_status` (`:281-307`); invariant `src/farmbench/engine/state/invariants-extra.ts#assertScheduledItems` (`:709-756`).
- **Why:** `pickupDay` is validated only as an integer `>= clock.day`; there is no upper bound. The scheduled item then computes `dueDay: dueDay > 365 ? dueDay - 365 : dueDay` and `dueYearIndex: year + 1`, so a pickup 800 days out persists `dueDay: 435`. The ordinal `dueYearIndex*365 + dueDay` happens to stay correct, which hides the defect, but every consumer that treats `dueDay` as a day-of-year is now wrong: `get_herd_status` passes it to `weatherForStateRead`, which catches the RangeError and returns `undefined`, so pickup risk silently reports `low`. `assertScheduledItems` only validates `input_delivery`/`contractor_booking` items, so no invariant catches it. The sibling `processorPickupFromSale` already does the correct single modulo (`((requested - 1) % 365) + 1`, `dueYearIndex + floor((requested - 1)/365)`), so the two booking paths disagree.
- **Exact fix:** either bound `pickupDay` to the current crop year (`<= 365` or the run horizon) in `send_to_processing`, or reuse `processorPickupFromSale`'s modulo arithmetic for the scheduled item, and extend `assertScheduledItems` to validate `kind === 'processing'` items (`dueDay` 1..365, positive amount, known source herd).
- **Positive regression:** book a pickup on day 400 from day 1; assert `dueDay` is in 1..365 with the correct `dueYearIndex`, the settlement lands on absolute day 400, and `get_herd_status` reports real pickup risk.
- **Negative regression:** a same-year or next-year pickup (day 20 or 366) keeps its current settlement date and amount, and the invariant rejects a hand-crafted item with `dueDay: 435`.

---

## Enhancement pass summary

| Finding | Disposition | Notes |
|---------|-------------|-------|
| PA-01 | Confirmed | `send_to_processing` reads `herdId` (`markets.ts:1328`, `:1356-1398`); the "open" note is stale as reported. |
| PA-W1 | Confirmed | Advisory-only weight advice (`market-rhythm.ts:167-182`); fix valid as written. |
| NEW-01 | New | Processor-outlet parity gap: lot hold, residue test, welfare-violation record (Medium). |
| NEW-02 | New | Unbounded `pickupDay` -> `dueDay > 365` hidden state (Low). |

Counts: 2 confirmed, 0 corrected, 0 invalidated, 2 new. Enhanced totals: Medium 1, Low 3, High 0,
Critical 0. No runtime was re-probed; all claims above are source-verified.
