# Gate 5 — Persistent

**Verdict: Pass (source-verified).**

| Field | Evidence |
|---|---|
| Public tool / action | Any structure/fuel/power action across rollover |
| Handler | `StructureState` (`state/storage-state.ts`), inventory lot, `extendedSystems.power` |
| Engine mutation | none reset these at year rollover; `normalizeWater` only touches `WaterState` (`water-rights.ts:119`) |
| Scheduler / Night caller | year rollover |
| Persisted state | condition, `stormDamagePct`, `floodProtected`, `fuelGrade`, `fuelContaminationPct`, `outageDaysRemaining`/`gridUp` |
| Observation | status rows |
| Recovery action | repair/refuel |
| Buyer / disposal gate | resale/outlet gates read same records |
| Ledger / NAV | no silent reset |
| Exact source symbol | `StructureState` |
| Evidence class | source-verified |

Damaged output (spoiled lots, contaminated diesel) persists in lot state rather than being reset by the year boundary.
