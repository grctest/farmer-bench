# Stage 9 — Interaction with crops, livestock and storage

**Entity:** greenhouse seam / protected structures · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `manage_greenhouse action=scout/beneficials`, transplant-to-field, postharvest/direct sale | source-verified |
| Handler | `scoutGreenhouse:410`, `releaseGreenhouseBeneficials:454`; `market-channels.ts` | source-verified |
| Engine mutation | `greenhouseSettlementDiseaseFactor:246` via `agronomy.ts:1174` reduces grade/quantity at harvest | source-verified |
| Storage gates | `storage-logistics.ts#storageCapacityAvailable:371`; `drying.ts#binEntryAllowed:1000` | source-verified |
| Ledger / invariant | `ledger.ts:141`; `assertStateInvariants` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Scout produces real pest/disease observations | `scoutGreenhouse:410`; `observe-views.ts:1948` | source-verified | Observable | PASS |
| Beneficial release changes persisted pest pressure | `releaseGreenhouseBeneficials:454` | source-verified | Effective | PASS |
| Disease factor reduces grade/quantity at harvest | `agronomy.ts:1174` | source-verified | Effective | PASS |
| Produce to storage gated | `storage-logistics.ts:371`; `drying.ts:1000` | source-verified | Reachable | PASS |
| Transplants become field stands, not duplicated lots | `transplants.ts` + invariant | source-verified | Settled | PASS |
| Postharvest/direct pay graded truth | `market-channels.ts` | source-verified | Settled | PASS |

**Gates:** all PASS.

**Findings:** none.

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.
