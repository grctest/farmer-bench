# Stage 6 - Predation and pasture

Predator controls, guardian dogs, pasture rotation/residual limits and forage budgets must feed live herd state.

## Evidence matrix

| Gate | Result | Evidence | Class |
| --- | --- | --- | --- |
| Exposed | Pass | `manage_predation` (`src/farmbench/tools/registry/predation.ts:27`), `manage_pasture` (`src/farmbench/tools/registry/field-work.ts:1481`), `manage_forage` (`src/farmbench/tools/registry-work-order-forage.ts:38`). | source-verified |
| Reachable | Pass | Herd registration, pasture acres, permits and cash gates run in handlers. | source-verified |
| Executed | Pass | `advancePredationNight` (`src/farmbench/engine/predation.ts:666`) and grazing functions mutate herd/pasture state. | source-verified |
| Effective | Pass | `checkRotation` and `grazePaddock` use `PADDOCK_REST_DAYS_REQUIRED` 21 and `RESIDUAL_MIN_CM` 8 (`src/farmbench/engine/grazing.ts:81-83`, `:243`, `:449`); stocking density and overstocking mortality are live (`src/farmbench/engine/housing-grazing.ts:96`, `:128`). | source-verified |
| Observable/recoverable | Pass | Predation status, dead-stock disposal notices, pasture status and forage budget. | source-verified |
| Settled/durable | Pass | Predation controls, paddock rest/residual and forage state persist in extended state. | source-verified |
| Repeatable/economical | Not re-probed | No runtime probe authorized. | not re-probed |

## Trace

- Public tools/schema: `manage_predation` actions `register|install|risk|hygiene|dispose|status`; `manage_pasture`; `manage_forage`.
- Registration/availability: predation, field-work and forage groups.
- Handler: predation registry; pasture assign/status/cut; forage budget/status.
- Engine mutation: predator controls and kills, paddock grazing debit/rest, forage budget.
- Scheduler/Night caller: predation Night and livestock grazing tick.
- Persisted state/invariants: herd predation seam, field pasture/forage, extended forage state.
- Observation/alert: `manage_predation status`, `get_observation`, dead-stock alerts.
- Ledger/NAV: control install/hygiene fees post to cash; forage and pasture inventory affect NAV.
- Source symbol: `src/farmbench/engine/predation.ts#advancePredationNight`; `src/farmbench/engine/grazing.ts#checkRotation`.
- Evidence class: source-verified.

## Stage verdict

**Fully functional at source level.** Runtime not re-probed.
