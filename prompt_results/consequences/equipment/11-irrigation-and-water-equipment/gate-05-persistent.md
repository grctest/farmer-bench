# Gate 5 — Persistent

**Verdict: Pass (source-verified).**

| Field | Evidence |
|---|---|
| Public tool / action | Any water action across a year boundary |
| Handler | `normalizeWater` (`water-rights.ts:119`), `burstActive` (`:1035`) |
| Engine mutation | resets only `usedMl`; leaves `expiresYearIndex`, `burstUntilDay`, `winterisedYearIndex`, `pivotUniformityPct` |
| Scheduler / Night caller | `runTick` / agronomy Night |
| Persisted state | absolute burst ordinal `yearIndex*365+day` (`:947`); right expiry year; winterisation stamp |
| Observation | `get_water_status` per-field `burst`, `burstUntilDay`, `repairDeadline`, `winterisation` (`tools/registry/water.ts:224-237`) |
| Recovery action | `repair_burst_pipe`, `buy_water_right`, `winterise_irrigation` |
| Buyer / disposal gate | `ensureFieldWater` refuses expired right (`:199-204`) |
| Ledger / NAV | none on reset |
| Exact source symbol | `normalizeWater`, `burstActive` |
| Evidence class | source-verified |

Damaged output persistence is weaker: the drought dock is not written to the lot, so damage does not survive into the sale unless the buyer gate is wired (F11-1).
