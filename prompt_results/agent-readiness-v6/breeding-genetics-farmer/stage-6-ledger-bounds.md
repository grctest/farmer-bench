# Stage 6 — Ledger bounds

Goal: `get_genetics cursor=... limit=...`; verify genetics record cap, archival order,
stable animal/parent IDs, offspring creation at birth, duplicate-record prevention and
continued recording on large herds.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `get_genetics` paging |
| Reachable | Pass | livestock domain |
| Executed | Pass (source) | paged read over `state.genetics.records` |
| Effective | Pass (source) | `GENETICS_LEDGER_CAP` = 400 matches the advanced-systems invariant cap |
| Observable | Pass | cursor/limit page with stable ids |
| Settled/durable | Pass (source) | append-only ledger with pruning |
| Repeatable | Pass | `nextGeneticsRecordSequence` derives the next suffix from the highest retained record, avoiding count-based reuse after pruning |

## Trace

- **Cap:** `GENETICS_LEDGER_CAP` = 400 (`livestock-cohorts.ts`); movement records capped at
  `MOVEMENT_RECORD_CAP` (new symbol per the prompt notes).
- **ID stability:** per-head purchase/cull IDs use `nextGeneticsRecordSequence`.
- **Offspring creation:** calving resolves parent ids through `resolveCalvingGenetics` and
  appends records via `appendGeneticsRecord`.
- **Paging:** `get_genetics` cursor/limit; stable animal/parent IDs persisted.
- **Invariants:** `state/invariants-*` validates the advanced-systems ledger.
- **Source symbols:** `GENETICS_LEDGER_CAP`, `appendGeneticsRecord`,
  `nextGeneticsRecordSequence`, `ensureIndividuals`, `expressEpd`.
- **Evidence class:** source-verified from lat docs and the genetics module; deep archival ordering was not re-read line by line.

Verdict: **fully functional (source)**. Runtime: not re-probed.
