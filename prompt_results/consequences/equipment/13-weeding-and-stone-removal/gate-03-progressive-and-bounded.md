# Gate 3 — Progressive and bounded

**Verdict: Pass (source-verified).**

| Field | Evidence |
|---|---|
| Public tool / action | Repeated escapes/passes, repeated stony harvests |
| Handler | `advanceWeedSeedbank` (`soil.ts:1249`), `projectWeedSeedbank` (`:1273`), `mechanicalSeedbankAfter` (`application-constraints.ts:1079`), `stoneBruiseDockagePct` (`soil-grading.ts:336`) |
| Engine mutation | seedbank clamped 0..1; stone clamped 0..3; dockage 0..0.12; damage prob 0..0.3 | 
| Scheduler / Night caller | Night agronomy |
| Persisted state | field scalars |
| Observation | alerts |
| Recovery action | control passes |
| Buyer / disposal gate | harvest |
| Ledger / NAV | bounded integer cents |
| Exact source symbol | `advanceWeedSeedbank`, `stoneBruiseDockagePct` |
| Evidence class | source-verified |

Growth scales with elapsed days (`days`), control subtracts a fixed share; stone effects are linear and capped. No unbounded runaway.

## Caveat
Stone load has no in-season growth source (F13-4), so stone progression is one-directional rather than compounding.
