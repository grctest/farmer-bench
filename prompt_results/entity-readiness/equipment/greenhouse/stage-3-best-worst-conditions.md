# Stage 3 — Best and worst conditions

**Entity:** greenhouse seam / protected structures · **Verdict: Mostly functional** (G2-02)

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `manage_greenhouse action=status/climate/service` | source-verified |
| Handler / Night | `greenhouse.ts:206+` status; `labor-system.ts:698` night advance | source-verified |
| Engine mutation | `advanceGreenhouseNight:313`; `greenhouse-climate.ts#greenhouseDiseaseFactor:196`, `#greenhouseDiseaseFactorForDay:213`, `#greenhouseSettlementDiseaseFactor:246-269` | source-verified |
| Settlement consumer | `agronomy.ts:1174` | source-verified |
| Observation | `observe-views.ts:1931-1950`; `observe.ts:2377` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Disease factor rises from humidity/temp and reduces yield/quality | `greenhouse-climate.ts:196,246`; `agronomy.ts:1174` | source-verified | Effective | PASS |
| Night advance applies temperature + disease progression | `advanceGreenhouseNight:313`; `labor-system.ts:698` | source-verified | Executed | PASS |
| Observation publishes setpoints/climate/disease/enabling tool | `observe-views.ts:1931`, `greenhouse.ts:206+` | source-verified | Observable | PARTIAL (G2-02) |
| Status disease == settlement disease | status `greenhouseDiseaseFactorForDay:213` vs settlement `:246` | source-verified | Observable | FAIL (G2-02) |

**Gates:** Exposed/Reachable/Executed/Effective PASS · Observable PARTIAL · Settled/Repeatable PASS.

**Findings:** G2-02 (Medium, narrowed).

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
