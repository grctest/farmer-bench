# Stage 6: weaning and sale gates

**Verdict:** Partially functional.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| No public `wean` action; newborns age via tick | Night tick | live | head ageing + `growth_curve` weight | Night | herd/cohort seam | n/a | n/a | livestock-tick.ts, livestock-growth.ts | source-verified |
| All sale outlets use the authoritative gate | `manage_livestock action=sell`, `sell_product`, `send_to_processing` | registered in livestock/markets registries | `livestockSaleGate` enforced | n/a | herd value removed once | blocks | balanced cash once | livestock-sale-gate.ts, registry-livestock.ts | source-verified |
| Standstill, quarantine, withdrawal and movement-cert gates apply | sale tools | gate checks live | guarded sale | n/a | n/a | block reasons | n/a | livestock-sale-gate.ts#livestockSaleGate | source-verified |
| Caller prices rejected; integer head enforced | sale tools | price authority is engine | no caller economics | n/a | n/a | n/a | ledger | markets.ts, registry-livestock-sales.ts | source-verified |

## Complete source trace

Newborns reach saleable state through Night ageing and `growth_curve`/weight; there is no public `wean` action to assume. Every sale outlet (`sell`, `sell_product`, `send_to_processing`) calls the authoritative `livestockSaleGate`, which enforces standstill, quarantine, withdrawal, movement-certificate, deadstock and head-count gates before removing herd value once and posting balanced cash. Caller-supplied prices are rejected.

## Stage findings

- No new finding.

## Evidence class note

All rows are **source-verified** against current `src/farmbench`. No dispatcher probe was run (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
