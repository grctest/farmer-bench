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

---

## M-37-C (Medium, needs caller confirmation) — Ordinary work completion may not be auto-logged

- **File/symbol:** `src/farmbench/engine/operations-log.ts#recordCompletedWorkOrder`,
  `#withAutoRecordedWorkOrders`; `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries`.
- **Why:** the prompt explicitly warns not to assume these have a live caller. If scheduler
  completion does not wrap `withAutoRecordedWorkOrders`, then a records-first agent must
  file every entry manually and any "gap closure" promise is misleading.
- **Exact fix:** confirm the scheduler completion path calls `withAutoRecordedWorkOrders`;
  if not, either wire it or document that filing is manual and remove any auto-backfill claim.
- **Positive regression:** complete a recordable work order via scheduler → an operations-log entry appears.
- **Negative regression:** a non-recordable order → no entry.

---

## L-37-D (Low, source-verified) — Read-only lot gate cannot itself reflect withdrawal

- **File/symbol:** `src/farmbench/engine/food-safety.ts#lotConsumptionBlock` (833-855).
- **Why:** the residue test is called with `withdrawalActive: false` (`:845`), so the
  lot-level gate alone never raises residue risk for withdrawal; correctness depends on
  every caller also running a withdrawal gate. If any outlet forgets, a lot could pass.
- **Exact fix:** accept an optional `withdrawalActive` in `lotConsumptionBlock` options and
  pass the per-lot withdrawal probe; or document the invariant and assert it.
- **Positive regression:** a lot under withdrawal is blocked at the lot gate.
- **Negative regression:** a clean lot is not blocked.
