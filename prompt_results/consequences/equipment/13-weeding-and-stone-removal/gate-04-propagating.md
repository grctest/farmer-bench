# Gate 4 — Propagating

**Verdict: Pass (source-verified).**

| Field | Evidence |
|---|---|
| Public tool / action | Stony/weedy field worked by shared equipment |
| Handler | Harvest dockage (`crop-completion-harvest.ts:692`), resistance carrier (`crop-operations.ts:234`), compaction (`soil-grading.ts:97`) |
| Engine mutation | lot quality/value; receiving-field resistance; compaction scalar |
| Scheduler / Night caller | harvest completion; weed completion |
| Persisted state | stored lot grade, per-field resistance, compaction |
| Observation | scouting resistance pressure (`scoutingVisibleResistance`, `application-constraints.ts:1896`) |
| Recovery action | clean implement, treatment |
| Buyer / disposal gate | commodity market/harvest |
| Ledger / NAV | lot value, repair |
| Exact source symbol | `crossFieldResistanceUplift`, `stoneBruiseDockagePct` |
| Evidence class | source-verified |

Spread reaches later implements/harvesters (stone damage), adjacent fields sharing uncleaned steel (resistance), stored lots (dockage) and field value (compaction/rotation pressure). Species-level seedbank spread is limited by F13-2.
