# Findings and fixes — records-logbook farmer

Fixed setup for every regression: seed 42, current ruleset, opening scenario
`standard diversified farm`, horizon 365 days. No runtime probe authorized; all findings
are **source-verified**.

---

## M-38-1 (Medium, source-verified) — One log entry clears several work orders

- **File/symbol:** `src/farmbench/engine/operations-log.ts#allDueRecords` (258-284).
- **Why:** a manual entry with no `workOrderId` satisfies *any* completed order whose
  action and `targetId` (field) match (`:271-273`). Filing one `spray` entry for field F
  clears every completed spray order on F, and it also inflates `operationsLogCoverage`.
  A deliberate-gap season is therefore under-priced.
- **Exact fix:** require a work-order-bound entry (`entry.workOrderId === order.id`) to
  clear a work order; treat free-form entries as satisfying at most one order, matched
  FIFO and consumed once.
- **Positive regression:** two completed spray orders on F, one manual entry → exactly one
  order cleared, one still due.
- **Negative regression:** (current) one entry clears both.

---

## L-38-A (Low, source-verified) — Log eviction can create a false gap

- **File/symbol:** `src/farmbench/engine/operations-log.ts#appendOperationsLogEntry` (75-85),
  `#operationsLogCoverage` (292-309).
- **Why:** the log is capped at 120 entries and evicts oldest. A completed order still in
  the last-120 recordable window can lose its matching entry to eviction while remaining
  countable, so it reappears as "due" (false gap) purely from retention pressure.
- **Exact fix:** in the coverage computation, treat an evicted entry as satisfied when the
  order predates the oldest retained entry, or retain a per-order high-water mark.
- **Positive regression:** >120 entries filed → old completed orders are not reported due.
- **Negative regression:** an actually-unfiled order is still reported due.

---

## L-38-B (Low, source-verified) — Auto-backfill duplicates a manual record

- **File/symbol:** `src/farmbench/engine/operations-log.ts#autoLoggedEntries` (120-139),
  `#recordCompletedWorkOrder` (153-165).
- **Why:** `autoLoggedEntries` builds its "present" set only from entries that carry a
  `workOrderId` (`:123-132`). A manual entry (no `workOrderId`) that already covers an order
  does not suppress the machine entry, so `withAutoRecordedWorkOrders` appends a second
  entry for the same completion; `fileOperationsLog`'s `ALREADY_FILED` dedup does not apply
  because the manual entry has no workOrderId.
- **Exact fix:** make the present-set match the same rule as `allDueRecords` (order id, or
  action+target for free-form entries), so an already-covered order is not re-appended.
- **Positive regression:** manually file spray on F, then run the scheduler backfill → no duplicate entry.
- **Negative regression:** an unrecorded order still gets a machine entry.
