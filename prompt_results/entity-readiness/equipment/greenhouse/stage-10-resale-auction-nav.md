# Stage 10 — Resale, auction and NAV

**Entity:** protected-cultivation structures · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `sell_structure`, auction path | source-verified |
| Handler / engine value | `machinery.ts#resaleValueAtCondition:400`, `#auctionRealisedGrossCents:1560` | source-verified |
| Seam disposal | `greenhouse-climate.ts#disableGreenhouseClimate:128` → `clearProtectedStructureSeams` | source-verified |
| NAV / scoring | `scoring.ts#computeNav` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Structures resale/auction at condition truth once | `machinery.ts:400,477,1560` | source-verified | Effective | PASS |
| Storm-damaged structure worth less | condition-driven resale | source-verified | Effective | PASS |
| Disposal removes structure from inventory | disposal handler | source-verified | Settled | PASS |
| Field seam cleared via distinct disable path | `disableGreenhouseClimate:128` | source-verified | Settled | PASS |
| `scoreFarmRun` counts both correctly | `scoring.ts` | source-verified | Settled | PASS |

**Gates:** all PASS.

**Findings:** None. Disposal seam resolved since stale audit.

**Scope:** no source/test/catalog/config/`lat.md/`/prompt/reference file modified; no sibling folder touched.
