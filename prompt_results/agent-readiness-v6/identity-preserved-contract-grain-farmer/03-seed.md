# Stage 3 - Seed and refuge

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## Gates

| Gate | Result |
|---|---|
| Exposed | Pass - `order_input` registered; `relicense_seed` registered |
| Reachable | Pass - catalog seed product, cash, supplier availability |
| Executed | Pass (source) - refuge gate runs before order acceptance |
| Effective | Pass (source) - refuge shortfall blocks; seed identity persisted into the lot |
| Observable/recoverable | Pass - `REFUGE_REQUIRED`/`REFUGE_SHORTFALL` name `order_input`; `relicense_seed` for saved-trait seed |
| Settled/durable | Pass (source) - deposit/cash posted once |
| Repeatable/economical | Not established |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Caller refuge acres are echoed, persisted refuge seam is checked at 20% | `src/farmbench/engine/input-market.ts#refugeOrderGate`, `#REQUIRED_REFUGE_PCT` | SV |
| Seed refuge check reports compliance without gating sale | `src/farmbench/engine/input-market.ts#seedOrderRefugeCheck` | SV |
| Delivery happens next morning | `src/farmbench/engine/input-market.ts#deliverDueInputOrders` | SV |
| Planting requires real seed inventory | `src/farmbench/engine/input-market.ts#requireSeedInventoryForPlantOrder`, `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` | SV |
| Programme contract matches a seed SKU | `src/farmbench/engine/specialty-contracts.ts#seedSkuGateMet` | SV |

## Trace

- Tools: `order_input` (M/A/E), `relicense_seed` (M/A/E).
- Availability: product in the input catalog; supplier stock; cash/deposit.
- Handler/engine mutation: schedules `input_delivery`, debits cash; seed lot minted on delivery.
- Scheduler/Night: delivery tick from `inputDeliveryEtaTick`.
- Persisted state/invariants: scheduled items bounded; refuge seam persisted.
- Observation: `pendingInputs`, seed alerts (`SEED_INVENTORY_SHORTAGE`).
- Ledger/NAV: deposit and remaining payment; inventory value.
- Rejection/recovery: shortfall is actionable; saved-trait license fine path via `stewardshipAudit(true).fineCents` in `src/farmbench/tools/registry/inputs.ts`.

## Notes

Caller attestations cannot replace persisted seed identity; the refuge gate echoes caller `refugeAcres`/`refugeTotalAcres` as ignored arguments.
