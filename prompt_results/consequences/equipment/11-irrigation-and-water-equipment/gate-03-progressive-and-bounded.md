# Gate 3 — Progressive and bounded

**Verdict: Pass (source-verified).**

| Field | Evidence |
|---|---|
| Public tool / action | Any irrigation pass; drought event |
| Handler | `applyIrrigateCompletion` (`water-rights.ts:1594`), `wellCapacityMm` (`:283`) |
| Engine mutation | `appliedMm = max(0, min(effectData.mm, remainingRightMm, remainingCapacityMm))` (`:1680`); `retainedMm = min(fieldCapacity, water+effective) - water` (`:1764`) |
| Scheduler / Night caller | drought event state (`droughtSeverityForState`, `:307`) |
| Persisted state | soil water clamped to `fieldCapacityMm`; `wastedWaterMm` recorded on the event |
| Observation | `IRRIGATION_OVERAPPLICATION` (`:1872`); `IRRIGATION_CAPACITY_CLAMPED` (`:1686`) |
| Recovery action | none needed; bounded by clamps |
| Ledger / NAV | energy priced on `appliedMm`, whole safe-integer cents (`irrigationEnergyCostCents`, `:800`) |
| Exact source symbol | `wellCapacityMm`, `irrigationEnergyCostCents` |
| Evidence class | source-verified |

Drought, freeze/burst and wear all worsen under explicit clamps: drought scales capacity by `1 - 0.25*severity`; soil water saturates at field capacity; burst window is 21 days. Integer settlement is enforced (`Number.isSafeInteger(cost)`, `:812`).
