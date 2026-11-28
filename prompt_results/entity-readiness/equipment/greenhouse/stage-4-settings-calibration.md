# Stage 4 — Settings and calibration

**Entity:** greenhouse seam / protected structures · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `manage_greenhouse action=climate` (`greenhouse.ts:95`) | source-verified |
| Handler / mutation | `setGreenhouseClimate:148` writes `field.greenhouseClimate` (mode/setpoint/humidity) | source-verified |
| Consumers | `advanceGreenhouseNight:313`; `greenhouseDiseaseFactorForDay:213`, `greenhouseSettlementDiseaseFactor:246`; energy `greenhouseEnergyFactorForDay:275+` | source-verified |
| Observation / ledger | `greenhouse.ts:206+`; `observe.ts:2377`; `ledger.ts:141` energy | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Setpoints written to persisted seam | `setGreenhouseClimate:148`; `withClimate:84` | source-verified | Executed | PASS |
| Stored values (not caller label) drive night + disease | `advanceGreenhouseNight:313`; `greenhouse-climate.ts:246` | source-verified | Effective | PASS |
| Out-of-range / missing setpoints fail safely | `setGreenhouseClimate` validation | source-verified | Recoverable | PASS |
| Settings + cost observable | `greenhouse.ts:206+`; `observe.ts:2377` | source-verified | Observable | PASS |
| Caller cannot declare perfect climate while paying nothing | energy factor + ledger | source-verified | Effective | PASS |

**Gates:** all PASS.

**Findings:** none unique (G2-02 carries on the disease readout).

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
