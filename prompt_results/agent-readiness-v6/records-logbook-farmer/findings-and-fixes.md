# Findings and fixes - records and logbook

## R-38-01 - Medium - One unbound log entry clears several work orders

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/operations-log.ts#allDueRecords` (`operations-log.ts:256-284`), matching at `:270-275`; consumed by `recordsDue` (`:286`), `operationsLogCoverage` (`:293`), `operationsLogAlerts` (`:313`), and by `get_records_status` (`records.ts:57`).
- **Why:** an entry without `workOrderId` satisfies every completed order with the same `operation` and `fieldId`. Two plantings on one field therefore need one entry, and coverage can read 100% while an order is undocumented. This is the still-open M-38-1, re-derived at its current owner.
- **Fix:** only let an unbound entry clear a due order when it is the single candidate for that `(action, targetId)` pair, or require a bound `workOrderId` for closure and treat unbound entries as narrative notes.
- **Positive regression:** two completed `plant` orders on field F-1 with one unbound `plant` entry → `recordsDue` still lists one order.
- **Negative regression:** one completed order plus one matching unbound entry → due list empty.

## R-38-02 - Medium - Never filing is cheaper than filing late

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/compliance.ts#sweepComplianceFilings` (`compliance.ts:314-447`), missing branch `:363-368` and marker `:443-444`; comparison `src/farmbench/engine/compliance-system.ts#evaluateComplianceFiling` (`:181-209`).
- **Why:** a missing filing is charged once, on the first Night after its due day, with `daysLate = 1`; the year marker then stops any further charge. A late filing is charged the full `filedDay - dueDay`, up to the cap. An agent that never files pays 2,500 cents where a day-200 filing pays the 75,000-cent cap.
- **Fix:** accrue the missing penalty to the cap (post incremental deltas with the marker storing the charged amount, or evaluate missing filings against a season-end day), so missing is never cheaper than late.
- **Positive regression:** leave the acreage report unfiled through the season → total penalty reaches the cap, not one day.
- **Negative regression:** filing on time posts nothing; filing late posts exactly `min(cap, daysLate * daily)` once.

## R-38-03 - Low - Log entry can be bound to an incomplete work order

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/operations-log.ts#fileOperationsLog` (`operations-log.ts:210-223`).
- **Why:** binding checks existence, operation match and duplicates, not `order.status`. A pre-filed row later satisfies `allDueRecords` and the retained-row requirement in `evaluateVerificationCheck`.
- **Fix:** require `order.status === 'complete'` before accepting `workOrderId`.
- **Positive regression:** filing against an in-progress order → `VALIDATION_ERROR`.
- **Negative regression:** filing against a completed order succeeds once and a second attempt is `ALREADY_FILED`.

## R-38-04 - Low - Actor identity is unvalidated

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/records.ts:34-36` and `operations-log.ts:100-118`, `:214`.
- **Why:** an unbound entry accepts any caller `actor` string, while machine entries always claim `owner` even when the order was executed by a hired operator.
- **Fix:** validate the actor against known operator ids for unbound entries and use `order.operatorId` for machine entries.
- **Positive regression:** `actor: 'not-an-operator'` → `VALIDATION_ERROR`; a machine entry for an order run by W-2 carries W-2.
- **Negative regression:** a bound entry keeps its operator and still dedupes.

## R-38-05 - Low - Implementation-map documents named by the prompt are absent

- **Evidence class:** source-verified (directory listing of `lat.md/`).
- **Where:** `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` do not exist.
- **Why:** stale navigation misleads the agent about current remediation state.
- **Fix:** restore the maps or point the prompts at the current documents (`compliance-trade.md`, `tool-catalog.md`, `tools.md`).
- **Positive regression:** every `lat.md/...` path in the prompt resolves.
- **Negative regression:** removing a referenced map fails the prompt-lint check.

## Notes

- No Critical or High finding: no money mint, state corruption or dead advertised capability was established. R-38-02 is an economic inversion, not a mint.
- M-38-3 is intentional design per the brief.
- All runtime behaviour is not re-probed.
