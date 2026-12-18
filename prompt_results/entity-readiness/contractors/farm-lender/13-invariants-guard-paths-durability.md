# Stage 13 - Invariants, guard paths and 365-day durability

**Contract:** `assertStateInvariants` holds after filing, pledging, breach, lien release and `runTick`, and across the year boundary; incomplete-package, breach, wrong-phase and sale-with-lien paths fail safely; a fixed-seed 365-day run using credit reaches terminal state without harness faults or money minting.

**Verdict:** Partial (source-verified invariants; runtime durability not re-probed).

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Covenant markers validated | `src/farmbench/engine/state/invariants-extra.ts#assertProgramsState` (lines 1960-2007) validates every breach/waiver/default/cure/new-debt/collateral marker: prefix shape, 1-2 parts, year safe integer `0..clock.yearIndex`, cure day `1..365` | source-verified |
| Funds validated | same function: every `programsState.funds` value must be a finite non-negative number | source-verified |
| Marker writes stay valid | `withCovenantMarker` stamps `clock.yearIndex`; `checkLenderCovenants` stamps the current year; cure day 313 <= 365 | source-verified |
| Filing / pledging / lien release keep the hub valid | they only append well-formed markers and non-negative funds; `deriveCollateralFunds` deletes and rebuilds `collateral_value:*` from live assets | source-verified |
| `runTick` invokes the hub | `src/farmbench/engine/tick.ts#runTick` checks invariants by default; the season cadence validates on Night close | source-verified |
| Year boundary | clock rolls 365 -> year+1 day 1; capex resets on day 1; year-stamped markers from the old year remain valid (`year <= clock.yearIndex`); consent marker is unyear-stamped and persists | source-verified |
| Incomplete package fails safely | no throw: writes terms and returns `OK` with `packageComplete: false`; rollover refuses and freezes | source-verified |
| Breach fails safely | waiver fee posts; no exception; default consequences are bounded markers | source-verified |
| Wrong phase | credit mutations declare `M/A/E`; the dispatcher returns `PHASE_NOT_ALLOWED` at Night without state change (`lat.md/tools.md`) | source-verified (registry) + committed-artifact (guard doc) |
| Sale with lien fails safely | `lienSaleGuard` returns a code and enabling tool; sale handlers return before posting cash or removing inventory | source-verified |
| 365-day durability | no fixed-seed run was executed in this audit | runtime: not re-probed |
| Money minting | no credit path credits cash without a matching debit or liability (see stage 10); the double-count and lien-release issues overstate borrowing/security, they do not mint cash | source-verified |

## Trace

- **Public tool/action and exact schema:** all credit mutations and the `end_phase`/`end_day` clock tools.
- **Registration and availability predicate:** credit tools unconditional in `M/A/E`.
- **Handler:** `finance-credit.ts`, `finance.ts`.
- **Engine mutation:** marker/funds writes; ledger postings.
- **Scheduler/Night caller:** `finance-system.ts#createFinanceSystem` -> `lending-night.ts#covenantsNight`.
- **Persisted state and invariants:** `programsState.applications`/`funds`, `finance`, `ledger`; hub `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.
- **Observation/alert:** notices and the lender observation.
- **Ledger/NAV settlement:** as stage 10.
- **Exact source symbol:** `src/farmbench/engine/state/invariants-extra.ts#assertProgramsState`.
- **Evidence class:** source-verified; runtime not probed.

## Assessment

The invariant hub does validate the lender's persisted seam, and every writer I traced produces markers inside the validated grammar. The guard paths are non-destructive: refusals return codes with the original state, and the Night pass returns ordinary state rather than throwing. What is not established is runtime durability: no fixed-seed 365-day run was executed (operator constraint), so terminal-state reachability, year-boundary snapshot round-trips and absence of harness faults are marked not re-probed rather than passed. The structural weaknesses that would matter in such a run are already recorded (frozen line never restored, consent persists across years, returned-payment repeatability).

## Findings

- LEND-07, LEND-09, LEND-12 (durability/state issues).
