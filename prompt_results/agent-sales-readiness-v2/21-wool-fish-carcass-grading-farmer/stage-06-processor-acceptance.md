# Stage 6 - Processor acceptance

Trace `processorDeliveryAcceptance`; does rejection or yield dockage reduce cash?

## Evidence matrix

| Item | Value | Source | Evidence |
|---|---|---|---|
| Gate | weight, welfare, disease, residue, capacity | `src/farmbench/engine/livestock-processing.ts:964-1024` | source-verified |
| Processor outlet call | `processorDeliveryAcceptance({...})` | `src/farmbench/tools/registry/markets.ts:1636-1648` | source-verified |
| Rejection path | returns `DELIVERY_REJECTED` with reasons | `src/farmbench/tools/registry/markets.ts:1649-1662` | source-verified |
| Payout | `transportOutcome.payoutMultiplier` x `processorStanding.priceMultiplier` | `src/farmbench/tools/registry/markets.ts:1712-1727` | source-verified |
| Acceptance multiplier consumer | divided back out in depth tool | `src/farmbench/tools/livestock/registry-livestock-depth.ts:765` | source-verified |

## Trace

Rejection is real: an unaccepted load returns no removed head and no payout. But at the
`markets` processor outlet the returned `priceMultiplier` (welfare premium minus weight
penalty) is **never applied**; the payout uses only the transport-welfare multiplier and
processor standing. The depth tool does consume it, so it is not globally dead.

## Verdict

Partially functional: rejection works, acceptance price dockage is dropped at the main
processor outlet (F21-2).
