# Stage 5 - Economics

Goal: reconcile plug cost, labour and lost-batch risk against the established crop's sale over two cycles under schema parity.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Effective | **not established** | no fixed-seed nursery margin. Plug costs, labour and batch loss are posted, but no committed evidence compares them with the established crop's sale | committed-artifact |
| Observable / recoverable | pass | batch status, field status and NAV reads | committed-artifact |
| Settled / durable | not verified | invariants exist; no replay run | not re-probed |
| Repeatable / economical | **not verifiable** | a second batch cycle is plausible (sequence ids prevent reuse) but unmeasured | - |

## Trace

- Reads: `get_field_status`, `get_nav_breakdown`, `manage_harvest status`.
- Engine: `src/farmbench/engine/scoring.ts#scoreFarmRun`.
- Committed artifact: `docs/reference/scripted-year-baseline.json`.

## Findings

- **F102-03 (High, economic)** plug-nursery profitability unproven.
