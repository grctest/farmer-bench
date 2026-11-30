# Orientation — chicken farmer

**Verdict: Partially functional — discovery of the poultry seam and next action is incomplete (CHK-03).** Evidence: source-verified (runtime not re-probed).

## Evidence matrix

| Gate / claim | Current source | Status | Evidence |
|---|---|---|---|
| Exposed | `poultryToolEntries` (`tools/registry/poultry.ts:23`), `get_herd_status`, `get_profit_levers`, `get_observation` | one manage_poultry registration | source-verified |
| Reachable | opening-state cash + herd predicates | status tools reachable | source-verified |
| Observation | `buildObservation` (`observe.ts`) | no `poultryNextActions[]` naming owning tools (CHK-03) | source-verified |
| Care-due / housing | care ledgers + `checkHousingCapacity` | live engine reads | source-verified |
| Withdrawal | shared `livestockSaleGate` | no dedicated poultry readout (CHK-05) | source-verified |

## Trace

The agent can discover the poultry seam, but no consolidated next-action list points to the owning tool for each due action, and there is no poultry-specific withdrawal status. CHK-03/CHK-05.

## How to fix

Add `poultryNextActions[]` in `observe.ts#buildObservation` and a `get_poultry_health_status` withdrawal/standstill readout.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — CHK-03 remains open in current source. Current relevant symbols: `src/farmbench/engine/poultry.ts#poultryNextActions`, `src/farmbench/engine/poultry.ts#poultryFlockObservation`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`. Historical stage analysis above is retained; no runtime probe was run.
