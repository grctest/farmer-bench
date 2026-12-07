# Stage 3 — Minerals

Trace `manage_livestock action=minerals`, deficiency-recording aliases, inventory
lots, quantity units, Night balancing and real correction of flags.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | `manage_livestock` minerals action; status in `get_herd_status` |
| Reachable | Pass (source) | Mineral-mix inventory required |
| Executed | Pass (source) | `mineralBalancingDose` (`livestock-nutrition.ts:285`), `applyMineralTick` (134) |
| Effective | Pass (source) | Deficiency flags corrected from real dose |
| Observable/recoverable | Pass (source) | `mineralStatus` state-derived (`livestock-nutrition.ts:186`), published (`foundation.ts:419`) |
| Settled/durable | Pass (source) | Inventory consumed; flags persisted |
| Repeatable/economical | Not re-probed | Dose economics not measured |

## Trace

- **Tool/schema.** `manage_livestock` `action=minerals` with product/lot and
  quantity aliases.
- **Handler.** `mineralBalancingDose` computes the dose; the handler consumes a
  mineral-mix lot.
- **Engine mutation.** `applyMineralTick` updates mineral state on the Night pass.
- **Scheduler/Night caller.** Livestock system.
- **Persisted state/invariants.** Herd mineral flags; inventory lot quantity.
- **Observation/alert.** `mineralStatus` in `get_herd_status`.
- **Ledger/NAV.** Mineral lot value leaves inventory; expense at purchase.
- **Source symbols.** `mineralBalancingDose` (285), `applyMineralTick` (134),
  `mineralStatus` (186).
- **Evidence class.** source-verified.

## Notes

CN-B is resolved: `mineralStatus` is state-derived and published by `herdStatus`.
Do not re-report it. Units are the mineral-mix lot's own unit; the handler rejects
a mismatched or insufficient lot. Stage verdict: **implemented, runtime not
re-probed.**
