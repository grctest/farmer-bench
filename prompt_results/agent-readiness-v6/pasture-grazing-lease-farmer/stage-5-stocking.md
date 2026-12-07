# Stage 5 — Stocking

Persona question: is overstocking enforceable and observable from aggregate pasture acres rather than a caller label?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass (source-verified) | stocking helpers consumed by the livestock tick and status |
| Reachable | Pass | herd + pasture acres persisted |
| Executed | Pass (source-verified) | `advanceHerdForTick` (`livestock-tick.ts:729`) applies condition/mortality |
| Effective | Pass (source-verified) | density computed from AU and acres; penalties are functions of density |
| Observable/recoverable | Pass | density and reserve cover readouts |
| Settled/durable | Partial | condition persisted; year boundary not probed |
| Repeatable/economical | Not verifiable | no probe |

## Trace

- **Tool/schema:** read via `get_herd_status`; enforced in tick.
- **Registration/availability:** n/a (engine path).
- **Handler/engine:** `stockingDensityAuHa` (`housing-grazing.ts:96`) = `head*auPerHead / (pastureAcres*0.404686)`; `overstockingConditionPenalty` (`:111`) rises to 2 points at double stocking; `overstockingMortalityUplift` (`:128`) caps at 0.05.
- **Scheduler/Night caller:** livestock tick (`advanceHerdForTick`).
- **Persisted state/invariants:** `AU_PER_HEAD_BY_SPECIES` (`:37`); herd condition and head.
- **Observation/alert:** condition and mortality outcomes; no caller-supplied density is accepted.
- **Ledger/NAV:** herd valuation through scoring.
- **Source symbols:** `stockingDensityAuHa`, `overstockingConditionPenalty`, `overstockingMortalityUplift`, `AU_PER_HEAD_BY_SPECIES`, `advanceHerdForTick`.
- **Evidence class:** source-verified.

## Notes

Density aggregates all `pastureAcres`; `pastureIntake` now also debits across all eligible fields (`livestock-tick-helpers.ts:142-162`), so the prior first-field-only mismatch (F1) is not present in current source.
