# Gate 2 — Immediate and stateful

**Verdict: Pass (source-verified).** The first material effect changes persisted state, not a transient counter.

| Field | Evidence |
|---|---|
| Public tool / schema | `irrigate_field` completion |
| Handler | `applyIrrigateCompletion` (`water-rights.ts:1594`) |
| Engine mutation | `fields[fieldIndex].soil.waterMm = targetWater` (`:1851`); `rights[].usedMl += volumeMl` (`:1794`); `irrigationEvents` append (`:1810`) |
| Persisted state | field soil water, water right usage, irrigation event, `lastIrrigationYearIndex/Day` |
| Observation | `IRRIGATION_OVERAPPLICATION` when `wastedWaterMm > 0`; `PIVOT_UNIFORMITY` |
| Ledger / NAV | utilities debit / cash credit (`:1930-1938`); `finance.cashCents -= costCents` (`:1944`) |
| Exact source symbol | `applyIrrigateCompletion` |
| Evidence class | source-verified |

Burst: `applyBurstToField` writes `field.burstUntilDay` (`:1023`). Winterise: `applyWinteriseCompletion` writes `winterisedYearIndex/Day` (`:1139`). Well test: `tools/registry/water.ts:491` writes `condition` and `lastTest*`.
