# Stage 4 — Settings and calibration

**Entity:** `grain_dryer` / `DryerState` · **Verdict: Mostly functional** (GD-03)

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `manage_storage action=dry_batch`; `buy_automation` controller | source-verified |
| Handler | `registry/storage.ts:1375`; `automation-effects.ts:388-392` | source-verified |
| Engine mutation | `drying.ts#dryerBatchFuelGallons:538`, `#dryerBatchHours:500`, `#dryingCostCents`; `state.dryer.fuelLitresPerBu` | source-verified |
| Calibration authority | `calibrated-livestock.ts#dryingFuelGalPerBuPerPoint:477-481` (band `:457`) | source-verified |
| Schema | `input-schema-fallbacks.json#buy_automation` generic keys only | source-verified |
| Observation / ledger | `observe.ts:2377`; `ledger.ts:141` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Batch math uses calibrated `fuelLitresPerBu` | `drying.ts:538`; `storage.ts:1375` | source-verified | Effective | PASS |
| Out-of-band setting fails safely | `resolveDryer:262-275` + `drying.ts:605-624` bounds | source-verified | Reachable | PASS |
| Temperature governs heat damage | `drying.ts:1053` above 35 °C | source-verified | Effective | PASS (GD-01 threshold) |
| Settings observable | `observe.ts:2377`; `storage.ts` status | source-verified | Observable | PASS |
| `buy_automation` has dryer-specific keys | generic `assetKind`/`kind`/`linkedId` only | source-verified | Exposed | PARTIAL (GD-03) |

**Gates:** Exposed PARTIAL · Reachable/Executed/Effective/Observable/Settled PASS · Repeatable PARTIAL.

**Findings:** GD-03 (Low); GD-01 threshold carries.

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
