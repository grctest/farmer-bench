# Stage 2 — Build and head-count gate

## Stage question

Does `buildDigester` refuse below 100 head, charge 2,000,000¢ once, create a NAV-bearing structure, post nothing on failure, and reject a second build with a specific code?

## Gate verdicts

| Gate | Verdict | Evidence class | Note |
|---|---|---|---|
| Exposed | Pass | source-verified | One `build_digester` entry (diversification.ts order 133). |
| Reachable | Pass | source-verified | Phase `M/A/E`; no other prerequisite. |
| Executed | Pass | source-verified | Synchronous posts and writes. |
| Effective | Pass | source-verified | Capital, structure and digester record created. |
| Observable | Pass | source-verified | `SCALE_NOT_MET` publishes required/current head and `buy_livestock`. |
| Settled & durable | Pass | source-verified | Ledger + structure + record persisted. |
| Repeatable | Pass | source-verified | `ALREADY_BUILT`; only one digester held. |

## Evidence matrix

| Claim | Exact location | Evidence class | Verdict |
|---|---|---|---|
| Head gate | `#buildDigester` lines 973-985 | source-verified | `SCALE_NOT_MET` with `navDeltaCents` and `enablingTool: buy_livestock`. |
| Power precondition | 986-996 | source-verified | `PRECONDITION_FAILED` with recovery tools. |
| Duplicate build | 997-1000 | source-verified | `ALREADY_BUILT`. |
| Capital check | 1001-1012 | source-verified | `INSUFFICIENT_FUNDS` with required/cash/revenue. |
| Capital post | 1016-1024 | source-verified | equipment debit / cash credit. |
| Decommission 10% | 1013-1041 | source-verified | losses / accounts_payable. |
| Structure | 1060-1070 | source-verified | resale 60% capital, condition 100, capacity head. |
| No post on failure | guards precede ledger | source-verified | Confirmed. |
| Species-blind gate | line 973 sums every herd's head | source-verified | **Gap:** non-manure species count. |

## Trace

`build_digester` → handler → `buildDigester(state, clock)` → head sum → power gate → already-built → cash → two ledger posts → `DigesterState` + structure → `assertStateInvariants` (`assertDiversifiedState`).

## Source-verified specifics and gaps

- The gate, once-only build and failure postings are correct (source-verified).
- Because the power check precedes the `ALREADY_BUILT` check, a second build during a grid outage reports `PRECONDITION_FAILED` rather than `ALREADY_BUILT`; message is still specific (BG-06, Low).
- Head is species-blind (BG-05, Low).
