# Stage 10 — Resale, auction and NAV

**Entity:** `fuel_tank` / `water_system` · **Verdict: Partial (FW-05 carries)**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `sell_structure`, auction path | source-verified |
| Handler / engine value | `machinery.ts#resaleValueAtCondition:400`, `#realisticResaleValueCents:477`, `#auctionRealisedGrossCents:1560` | source-verified |
| Haircut | `machinery.ts#USED_MACHINE_SALE_HAIRCUT_PCT:1503` | source-verified |
| NAV / scoring | `scoring.ts#computeNav` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Sale price from source truth, not caller label | `machinery.ts:400,477` | source-verified | Effective | PASS |
| Cash/NAV post once | ledger pair + `computeNav` | source-verified | Settled | PASS |
| Damaged utility worth less | condition-driven resale | source-verified | Effective | PASS |
| Disposal removes asset and remaining inventory | disposal handler | source-verified | Settled | PASS |
| Published anchor equals cash realisation | `scenario.ts:111,119` vs `machinery.ts:1503` | source-verified | Observable | PARTIAL (FW-05) |

**Gates:** functional gates PASS; observation basis PARTIAL.

**Findings:** FW-05 (Medium).

**Scope:** no source/test/catalog/config/`lat.md/`/prompt/reference file modified; no sibling folder touched.
