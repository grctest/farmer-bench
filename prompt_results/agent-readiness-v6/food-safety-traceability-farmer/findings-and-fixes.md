# Findings and fixes — food-safety/traceability farmer

Fixed setup for every regression: seed 42, current ruleset, opening scenario
`standard diversified farm`, horizon 365 days. No runtime probe was authorized; all
findings are **source-verified**.

---

## H-37-1 (High, source-verified) — Lineage-specific withdrawal can be missed or over-applied

- **File/symbol:** `src/farmbench/engine/food-safety.ts#matchingWithdrawalActive` (75-100);
  consumers `#residueTestAcrossLots` (299-350), `src/farmbench/engine/value-added-processing.ts#finishedGoodSaleGate`
  (434-469), `#gradedLotSaleGate` (345-371), `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`.
- **Why:** for a raw product with no `sourceHerdIds`, the check falls back to
  *species-wide* (`:91-99`): it can block a clean lot because an unrelated same-species herd
  is in withdrawal (false positive), and when a lot names one herd id that is not the
  treated herd (commingled or stale lineage) it checks only that herd and misses the
  treated one (false negative). For `processed_*` products with no source ids it returns
  `false` (`:87-90`), so a post-processing treatment is missed unless the source lot
  carried a `sourceHerdId`. `residueTestAcrossLots` also accepts a single
  `withdrawalActive` boolean applied to every lot when `withdrawalActiveForLot` is not
  supplied, which cannot be correct for a multi-lot sale.
- **Exact fix:** resolve `sourceHerdIds` via `lotSourceHerdIds` for every lot and never fall
  back to species-wide for a lot that has lineage; when lineage is missing, treat it as a
  traceability failure (surface it, don't silently pass). Require `withdrawalActiveForLot`
  in `residueTestAcrossLots` or compute it per lot.
- **Positive regression:** treat herd A; sell a lot from clean herd B (with B's source id)
  → sale not blocked by A's withdrawal.
- **Negative regression:** treat herd A; sell a commingled lot naming herd B but containing A's
  product → must block (current code misses this).
- **Re-verified:** `matchingWithdrawalActive` is still at `food-safety.ts:75-100` with the species fallback at `:94-99` and the processed-product early `false` at `:87-90`; `residueTestAcrossLots` still falls back to one boolean at `:326-327` (source-verified). One more caller instance: the read-only residue readout `tools/registry/quotes.ts:828-839` passes no `withdrawalActiveForLot`, so its preview can disagree with the sale gate for multi-lot sales.
- **Fix assessment:** Valid as written. `livestockLotWithdrawalBlock` (`tools/livestock/registry-livestock-sales.ts:675-688`) already blocks raw lineage products before the residue draw, so the fix should extend that path, not duplicate it.

---

## M-37-A (Medium, source-verified) — Inherited withdrawal is a processing-time snapshot

- **File/symbol:** `src/farmbench/engine/value-added-processing.ts#sourceWithdrawalUntilTick`
  (414-431), `#finishedGoodSaleGate` (457-467).
- **Why:** `sourceWithdrawalUntilTick` is computed once at processing and stored on the
  batch. A treatment started *after* processing is caught only through
  `matchingWithdrawalActive`, which needs a resolvable source herd id; if the source lot
  has none, the post-processing treatment is not seen.
- **Exact fix:** at sale, always re-derive source herd ids from the source lot chain and run
  `matchingWithdrawalActive`; if lineage is missing, refuse with `TRACEABILITY_INCOMPLETE`.
- **Positive regression:** process clean milk, then treat the source herd, then sell → `WITHDRAWAL_ACTIVE`.
- **Negative regression:** process milk from herd A, treat herd B → sale not blocked.
- **Re-verified:** `sourceWithdrawalUntilTick` is still at `value-added-processing.ts:414-431` and `finishedGoodSaleGate` still checks the stored tick at `:457-467` (source-verified). The gate re-derives only `sourceLot.sourceHerdId`, not `lotSourceHerdIds(sourceLot, state.inventory)` (`:450-456`), so the fix's "always re-derive from the source lot chain" is the right target.
- **Fix assessment:** Valid as written.

---

## M-37-B (Medium, source-verified) — Traceability satisfied by an arbitrary origin string

- **File/symbol:** `src/farmbench/engine/food-safety.ts#traceabilityComplete` (382-405).
- **Why:** an `origin` object is accepted when *any* of its values is a non-empty string
  (`:399-403`). A lot with `origin: { note: "x" }` is "traceable", so the
  `TRACEABILITY_INCOMPLETE` gate and foreign-matter risk can be bypassed by a cosmetic origin.
- **Exact fix:** require a typed origin reference (a known seed lot, harvest report, herd id
  or `processedFromLotId` that resolves in inventory), not an arbitrary string value.
- **Positive regression:** origin naming a real herd/seed lot → traceable.
- **Negative regression:** `origin: { note: "x" }` → not traceable (currently passes).
- **Re-verified:** `traceabilityComplete` is still at `food-safety.ts:382-405`; the any-string origin acceptance is at `:399-403` (source-verified).
- **Improved fix:** stage the tightening. `traceabilityComplete` is shared by the residue draw (`:328`), the consumption gate (`:826`) and `finishedGoodSaleGate` (`value-added-processing.ts:444`), and it also accepts a bare `origin` string (`:398`). First enumerate every origin shape actually written by harvest/postharvest/processing, then require a typed origin only for shapes that exist; keep the legacy string acceptance behind a documented deprecation until save-state migration is covered, otherwise existing traceable grain lots could start failing `TRACEABILITY_INCOMPLETE`.

---

## [INVALIDATED] M-37-C (Medium, needs caller confirmation) — Ordinary work completion may not be auto-logged

- **File/symbol:** `src/farmbench/engine/operations-log.ts#recordCompletedWorkOrder`,
  `#withAutoRecordedWorkOrders`; `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries`.
- **Why:** the prompt explicitly warns not to assume these have a live caller. If scheduler
  completion does not wrap `withAutoRecordedWorkOrders`, then a records-first agent must
  file every entry manually and any "gap closure" promise is misleading.
- **Invalidated:** the caller confirmation succeeds. `withAutoRecordedWorkOrders` is imported and called at `src/farmbench/tools/registry/scheduler.ts:1118` (verify-tool completion), and `recordCompletedWorkOrder` is called for every completed order at `src/farmbench/engine/scheduler/index.ts:2343-2346` (source-verified). Auto-logging is wired, so no defect remains.
- **Exact fix:** none needed; keep the two regression scenarios below as guard tests.
- **Positive regression:** complete a recordable work order via scheduler → an operations-log entry appears.
- **Negative regression:** a non-recordable order → no entry.

---

## L-37-D (Low, source-verified) — Read-only lot gate cannot itself reflect withdrawal

- **File/symbol:** `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` (816-857; originally cited 833-855).
- **Why:** the residue test is called with `withdrawalActive: false` (`:845`), so the
  lot-level gate alone never raises residue risk for withdrawal; correctness depends on
  every caller also running a withdrawal gate. If any outlet forgets, a lot could pass.
- **Exact fix:** accept an optional `withdrawalActive` in `lotConsumptionBlock` options and
  pass the per-lot withdrawal probe; or document the invariant and assert it.
- **Positive regression:** a lot under withdrawal is blocked at the lot gate.
- **Negative regression:** a clean lot is not blocked.
- **Re-verified:** `lotConsumptionBlock` is at `food-safety.ts:816-857` and still passes `withdrawalActive: false` to `residueTestOutcome` at `:845` (source-verified).
- **Fix assessment:** Valid as written; every shared outlet already funnels through `sharedOutletLotBlock` (`food-safety.ts:904`), so a per-lot probe option would not create a second gate.

## Enhancement pass summary

| Finding | Disposition |
|---|---|
| H-37-1 | Confirmed (High); fix valid, strengthened with the `quotes.ts` caller instance |
| M-37-A | Confirmed (Medium); fix valid |
| M-37-B | Confirmed (Medium); fix improved with a staged-migration requirement |
| M-37-C | Invalidated (auto-logging has live callers at `scheduler.ts:1118`, `scheduler/index.ts:2345`) |
| L-37-D | Confirmed (Low); fix valid |

Counts: 4 confirmed, 0 corrected, 1 invalidated, 0 new. Original verdict **Partially functional** -> enhanced **Partially functional** (unchanged; H-37-1 remains High).
