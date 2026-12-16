# Stage 7 — Settlement

Question: do cash, NAV and outcomes match across all perturbation profiles?

## What works

- Settlement is a function of canonical committed state; since translation restores the canonical call before dispatch (Stage 5), the ledger, cash and NAV for a given action sequence are profile-independent.
- Perturbation is recorded as run-mode metadata (`src/farmbench/runner/labels.ts#RunModeLabels`, provenance `perturbation` field) rather than as state.

## What is broken or missing

- Only the `units` profile can change a number the dispatcher sees (hectare conversion), and only for the explicit `area_hectares` keys; with `unitsHint` false, `acres`-named values pass through untouched, so a model that follows the hectares hint literally and sends hectares under `acres` would settle a 2.47x area (F3). The prompt explicitly instructs acres, which mitigates it.

## Evidence

- Source-verified: `perturbation.ts#translateMetricAreas`; `session.ts` line 1111.
