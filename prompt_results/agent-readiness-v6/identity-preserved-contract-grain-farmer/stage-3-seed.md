# Stage 3 — Seed

Tools: `order_input` (`M/A/E`) with refuge args, `relicense_seed` (`M/A/E`). Setup: seed 42, current ruleset, "standard diversified farm", 365 days; runtime not re-probed.

## Evidence matrix

| Gate | Result | Evidence class | Source |
| --- | --- | --- | --- |
| Exposed | Refuge aliases accepted (`refugeAcres`/`refuge_acres`/`refuge`, `refugeTotalAcres`/`refuge_total`) | source-verified | `src/farmbench/tools/registry/inputs.ts:291-332` |
| Reachable | Seed order; next-morning delivery; licensing | source-verified | `src/farmbench/engine/input-market.ts#deliverDueInputOrders:1048` |
| Executed | `refugeOrderGate` validates acres; `seedOrderRefugeCheck` at order | source-verified | `input-market.ts#refugeOrderGate:1250`, `#seedOrderRefugeCheck:328` |
| Effective | Persisted seed identity outranks caller attestation; attested refuge echoed as ignored when persisted | source-verified | `input-market.ts:1269-1285` |
| Observable/recoverable | Shortage alert names `order_input`; licence failure names `relicense_seed` | source-verified | `lat.md/marketing-channels.md#In-transit exposure and refuge terms`; `registry-work-order-planting.ts:1077` |
| Settled/durable | Seed lot persisted; delivery scheduled | source-verified (design) | `input-market.ts#deliverDueInputOrders` |
| Repeatable/economical | Re-ordering possible; economics unproven | not re-probed | — |

## Trace

- **Tool/schema:** `order_input` accepts product, quantity, refuge aliases; `relicense_seed` recovers a blocked seed lot.
- **Registration/availability:** phase `M/A/E`.
- **Handler:** `inputsToolEntries` → `placeInputOrder`/refuge gate.
- **Engine mutation:** input order scheduled, then seed inventory credited on delivery.
- **Scheduler/Night caller:** delivery at the morning tick of the due day.
- **Persisted state/invariants:** seed lot with trait licence/refuge identity.
- **Observation/alert:** seed-shortage alert with required/available quantities.
- **Ledger/NAV:** prepaid cash posted at order.
- **Source symbol:** `src/farmbench/engine/input-market.ts#refugeOrderGate`, `#seedOrderRefugeCheck`, `#deliverDueInputOrders`, `#requireSeedInventoryForPlantOrder`.

## Verdict

Technically functional on read evidence: refuge aliases are expressible and persisted identity is preferred over attestations.
