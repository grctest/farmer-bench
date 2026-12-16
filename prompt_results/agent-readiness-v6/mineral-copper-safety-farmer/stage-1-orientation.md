# Stage 1 — Orientation

Verdict: **fully functional**
Evidence: source-verified.

## Question
Do `assess_mineral_status`, `get_herd_status`, `get_welfare_report` and `track_condition` show inventory, daily need, cover, deficiency flags, BCS trend and copper band without implying a diagnosis the engine cannot make?

## Trace

| Element | Value |
|---|---|
| Public tools | `assess_mineral_status` (`src/farmbench/tools/registry/w3-read-tools.ts:494`), `assess_copper_risk` (`w3-read-tools.ts:545`), `get_herd_status` (`foundation.ts:282`), `get_welfare_report`, `track_condition` (`animal-care.ts:902`) |
| Engine | `src/farmbench/engine/livestock-nutrition.ts#mineralStatus` (215), `#mineralBalanceReport` (348), `#assessCopperRisk` (675) |
| Persisted state | `herd.minerals` inventory and deficiency flags, condition history |
| Observation | mineral status block in herd status; copper risk band is explicitly `provisional: true` |
| Ledger/NAV | read-only |
| Invariant | `assertLivestock` |
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass (provisional labelled); Observable pass; Settled n/a; Repeatable pass.
