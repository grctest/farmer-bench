# Gate 7 — Recoverable at real cost

**Verdict: Pass with caveat (source-verified).**

| Field | Evidence |
|---|---|
| Public tool / action | `repair_structure`, `repair_infrastructure_asset`, `protectAssetsFromFlood`, incident response, `schedule_fuel_delivery`, `refuel_generator`, greenhouse service |
| Handler | `machinery-repair.ts:478-547`; `protectAssetsFromFlood` (`infrastructure-assets.ts:1569`) |
| Engine mutation | condition gain capped; `constructReady` cleared; storage failure cleared at 100 (`machinery-repair.ts:538-540`) |
| Scheduler / Night caller | ledger posting via `applyEffects` |
| Persisted state | repaired condition; storm stamp scaled down |
| Observation | result `data.condition`, `costCents` |
| Recovery action | listed above |
| Buyer / disposal gate | n/a |
| Ledger / NAV | repairs debit / cash credit, priced from full-condition basis (`:494-497`) |
| Exact source symbol | `repairStructureToolEntries`, `protectAssetsFromFlood` |
| Evidence class | source-verified |

Bounded and once per call; history is preserved because `stormDamagePct` clears only at 100. Caveat: nightly protected energy is not charged when cash is short (F12-2).
