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
- Re-verified: `operations-log.ts:258-284` (match predicate `:268-274`) (source-verified). Fix
  assessment: Valid as written, but it must be implemented as one shared matcher consumed by
  `allDueRecords`, `autoLoggedEntries` and `operationsLogCoverage` - otherwise it collides with the
  L-38-B fix below (see that section).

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
- Re-verified: `operations-log.ts:75-85` (cap `MAX_OPERATIONS_LOG_ENTRIES = 120`, `:14`),
  `:292-309` (source-verified). Fix assessment: **Needs improvement** - the "treat an evicted entry
  as satisfied when the order predates the oldest retained entry" option would also forgive orders
  that were genuinely never filed. Prefer the per-order high-water mark (or keep machine-filed
  entries out of the eviction pool) so retention pressure never manufactures *or* erases evidence.
  Regression scenarios stay as written, plus: an old, never-filed order still reports due after
  eviction pressure.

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
- Re-verified: `operations-log.ts:120-139`, `:153-165` (source-verified). Fix assessment: Valid as
  written but only if it shares the exact matcher introduced for M-38-1; two independently written
  "covers" predicates would immediately drift again. Apply both fixes together.

---

## New findings (enhancement pass)

### NEW-01 (Medium, source-verified) - A log entry can be filed against an incomplete work order

- **File/symbol:** `src/farmbench/engine/operations-log.ts#fileOperationsLog` (:199-248, binding
  checks `:209-223`); `src/farmbench/tools/registry/records.ts#file_log_entry` (:24-52);
  `#recordCompletedWorkOrder` (:153-165).
- **Why:** binding a `workOrderId` validates only that the order exists and that
  `order.operation === action`; the order's status and field are never checked. An agent can file
  the evidence entry while the order is still `proposed`/`queued`/`active`, and the entry carries
  `filedByAgent: true`. When the order later completes, `allDueRecords` (`:268-274`) counts the
  pre-filed entry as the record and `recordCompletedWorkOrder` skips the machine entry because an
  entry with that `workOrderId` already exists (`:159-164`). The log therefore records work before
  it happened and suppresses the completion-time record - the opposite of evidence-first
  recordkeeping. `targetId` is also unvalidated against the order's field.
- **Exact fix:** reject a `workOrderId` binding unless the order is `complete` (or record the bound
  status on the entry and require a completion-time entry before it counts as coverage); validate
  `targetId`, when supplied, against `order.fieldId`.
- **Positive regression:** file against a queued order → `PRECONDITION_FAILED` (or the entry is
  marked non-covering); after completion a machine entry is still written.
- **Negative regression:** file against a completed order with the matching action → accepted once,
  and a second filing returns `ALREADY_FILED`.

---

## Enhancement pass summary

| Finding | Disposition |
|---------|-------------|
| M-38-1 | Confirmed (source-verified); fix valid, must share one matcher with L-38-B |
| L-38-A | Confirmed (source-verified); fix needs improvement (high-water mark preferred) |
| L-38-B | Confirmed (source-verified); fix valid if applied with M-38-1 |
| NEW-01 | New Medium - evidence can be pre-filed against an incomplete work order |

Counts: confirmed 3, corrected 0, invalidated 0, new 1.
