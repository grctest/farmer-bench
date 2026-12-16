# Stage 6 - Missing fidelity

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none.

## What works

- Whole records are dropped by id with a seeded draw (`withoutRecord`, observability.ts:242-255): fields, herds, work orders and notices in the observation path.
- The primary counts are republished: `fieldCount: fields.length`,
  `workOrderCount`, `workOrderIds`, `noticeCount: notices.length`
  (observability.ts:256-265).
- The omitted total is reported in the note (270-272), and the level is disclosed in `observability`.
- `applyAgentObservability` extends the record-removal list to inventory, lots,
  alerts, deadlines, records, machines, workers, contracts, loans, policies and
  more (MISSING_RECORD_KEYS, observability.ts:292-315), with protected keys for
  memory.

## What is broken or missing

- **Derived counts desync:** `actionableNotices` and `noticesDropped` are spread from the original observation (observability.ts:257-265) and are not recomputed after notices are removed, so the missing view can claim more actionable notices than it shows (or a negative dropped count relationship).
- Other derived fields over removed collections (for example per-field summaries in alerts or readiness rows referencing a dropped herd) are not reconciled.
- Removal is per id at 20% per collection, so an alert can reference a field that was dropped while the field count is corrected - cross-references are not cleaned.

## Fix

- Recompute every count from the retained arrays in one helper (not ad hoc), and drop dependent records whose parent was removed (or mark them `parentMissing`).
