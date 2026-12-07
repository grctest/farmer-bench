# Stage 5 - Covenant check

Trace `checkLenderCovenants`: does it evaluate breaches on live state and NAV?

## Evidence matrix

| Check | Result | Evidence | Class |
| --- | --- | --- | --- |
| Called from Night finance | Yes | `src/farmbench/engine/finance/lending-night.ts:178` | source-verified |
| Uses live NAV | Yes | same (`computeNav(checked).total`) | source-verified |
| Evaluates seven covenants | Yes | `src/farmbench/engine/lender.ts:972-980` | source-verified |
| Collateral-sale input is read | Yes | `src/farmbench/engine/lender.ts:957-959` | source-verified |
| Marker is cleared on cure | **No** | `src/farmbench/engine/lender.ts:985-987` | source-verified |

## Per-stage trace

- **Tool/schema**: `checkLenderCovenants(state, clock, navCents): FarmState`.
- **Registration/availability**: engine function called by `covenantsNight`.
- **Handler**: returns early before `COVENANT_CHECK_DAY` (day 306); computes `covenantResults(covenantInputsFromState(...))`; filters breaches.
- **Engine mutation**: rewrites `programsState.applications` and may post a waiver fee (stage 6).
- **Scheduler/Night caller**: `covenantsNight` (`src/farmbench/engine/finance/lending-night.ts:162-208`).
- **Persisted state/invariants**: breach/waiver/cure markers in `applications`; step-up in `funds`.
- **Observation/alert**: `COVENANT_WAIVER` notice appended.
- **Ledger/NAV**: waiver fee debits cash and professional fees.
- **Source symbol**: `src/farmbench/engine/lender.ts#checkLenderCovenants`.
- **Evidence class**: source-verified; committed-artifact (`tests/unit/engine/p1-lien-covenants.test.ts:99-120`).

## What works

The check runs on live state and live NAV during the season, not just in a fixture, and the committed spec shows the capex/new-debt/collateral inputs can move to breached.

## What is broken or missing

The `collateral_sold_without_consent` marker is treated like a durable application record: `kept` removes only `COVENANT_BREACH_PREFIX` entries (`src/farmbench/engine/lender.ts:985-987`), so the marker survives year boundaries, lien releases and cures. See F14-1.

## Fix

See F14-1: clear the marker when the underlying pledge is released (or make it year-scoped like the breach markers).
