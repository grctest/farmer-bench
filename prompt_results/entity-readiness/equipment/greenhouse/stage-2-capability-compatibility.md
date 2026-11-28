# Stage 2 — Capability and compatibility

**Entity:** greenhouse seam / protected structures · **Verdict: Mostly functional** (G2-01)

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `manage_greenhouse` actions climate/scout/beneficials/status (`greenhouse.ts:38-241`) | source-verified |
| Handler | `greenhouse.ts:95` setpoint, `:112` scout, `:177` beneficials | source-verified |
| Engine mutation | `setGreenhouseClimate:148`, `scoutGreenhouse:410`, `releaseGreenhouseBeneficials:454` (`greenhouse-climate.ts`) | source-verified |
| Validation | `enableGreenhouseClimate:90-118` (`PREREQUISITE`, `ALREADY_CONTAINED`) | source-verified |
| Observation | `observe.ts#buildObservation:2377`; `observe-views.ts:1931` distinguishes seam | source-verified |
| Invariant | `invariants-extra.ts:1008` climate invariant; `tick.ts:103` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Setpoints only accepted if seam supports | `setGreenhouseClimate:148` + field lookup | source-verified | Reachable | PASS |
| Beneficials only valid species for active crop | `releaseGreenhouseBeneficials:454` | source-verified | Effective | PASS |
| Climate-less field refused under greenhouse label | `PREREQUISITE` at `greenhouse-climate.ts:100` | source-verified | Reachable | PASS (G2-01 doc) |
| Schemas admit all handler actions | `greenhouse.ts:38-241` one action switch | source-verified | Exposed | PASS (G2-04 doc) |
| Caller cannot forge climate state | handlers read persisted `field.greenhouseClimate` | source-verified | Reachable | PASS |

**Gates:** Exposed/Reachable/Executed/Effective/Observable/Settled/Repeatable PASS (G2-01 disclosure).

**Findings:** G2-01 (Medium), G2-04 (Low).

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
