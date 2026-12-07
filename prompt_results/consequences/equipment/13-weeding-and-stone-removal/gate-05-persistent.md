# Gate 5 — Persistent

**Verdict: Pass (source-verified).**

| Field | Evidence |
|---|---|
| Public tool / action | Any pass across ticks/phases/years |
| Handler | `FieldState` scalars (`state/field-state.ts:184` etc.) |
| Engine mutation | none reset seedbank/stone/compaction/resistance at rollover |
| Scheduler / Night caller | year rollover |
| Persisted state | `weedSeedbank`, `stoneLoad`, `compaction`, resistance stamps, machine condition |
| Observation | status/scouting |
| Recovery action | treatment/repair |
| Buyer / disposal gate | resale by condition |
| Ledger / NAV | no silent reset |
| Exact source symbol | `FieldState` |
| Evidence class | source-verified |

Multi-season pressure is explicitly projected (`projectWeedSeedbank`, `deepCompactionCarryover`), not cleared.

## Caveat
Weed species lines are not persisted (F13-2), so only the scalar survives.
