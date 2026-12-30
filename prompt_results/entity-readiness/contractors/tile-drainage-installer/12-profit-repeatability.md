# 12 — Profit, invariants and repeatability

**Stage verdict: Partially functional; runtime not re-probed.** The seeded pool, quote curve, booking/settlement, cancellation, storm blowout and standing loop are present in source and reusable across seasons. Economic viability is **not established**: no fixed-seed 365-day run executed, and source arithmetic shows a NAV arbitrage (F-01) that would dominate any real profitability reading.

## Evidence matrix

| Gate | Result | Evidence class |
|---|---|---|
| Fixed-seed 365-day reconciliation | Not executed (no operator authorization for a dispatcher probe) | historical / not probed |
| Pool reseeds by season | `contractorPoolCrewDays` keys on `yearIndex*365 + weekIndex*7` with `rngPhaseCoordinate(yearIndex, ...)`, so each year draws a distinct pool (10..14 for tiling) | source-verified |
| Quote history persists | The quote surface is deterministic from seed + week; quotes are not stored as history rows, so past quotes are recomputable but not persisted separately | source-verified |
| Standing persists across years | `state.reputation.counterparties.contractor.score` is core persisted state | source-verified |
| Drainage effect endures | `field.drainage` persists; instruction/decay (`decayTileCondition` 0.015/yr, floor 0.35) and once-per-year blowout cooldown; repair restores condition ≥ 0.9 | source-verified |
| Guard: week-38 starvation | `CONTRACTOR_UNAVAILABLE` when `bookContractor` finds no available crew-days; `nextAvailableWeek` hint can be null if all 8 weeks full | source-verified |
| Guard: storm blowout | Night `stormTileBlowoutProbability` roll (gated to storms, capped 0.95), `applyTileBlowout`, cooldown once/year, repair order | source-verified |
| Guard: 0% capacity | `bookContractor` refuses without posting; no `RangeError` leak on the guarded paths | source-verified |
| Guard: wrong phase | `PHASE_NOT_ALLOWED` from the dispatcher | source-verified |
| Guard: cancellation | 25% penalty + −3 standing, no tile effect | source-verified |
| Guard: already tiled / frozen | rejected (immediate) or deferred/forfeited (booking) | source-verified |
| Invariants | `assertDrainageState`, `assertScheduledItems`, `assertLedgerBalanced`, `assertStateInvariants` cover tile bounds, booking identity, ledger balance | source-verified |
| Technical support vs economics separated | Technical loop is substantial; economic outcome not run and source arithmetic flags F-01 | source-verified / not probed |

## Economic reconciliation (source arithmetic, not runtime)

For a field of `A` acres:

1. **Charge:** `ratePerAcre × A` where `ratePerAcre` ∈ [12,000, 30,000] (tiling base 12,000; ceiling 2.5×).
2. **Ledger:** cash −`ratePerAcre × A`; `structures` +`ratePerAcre × A`; net assets unchanged by the posting itself.
3. **NAV:** `fieldTileValueCents = 95,000 × A × condition × (effective/design)`. As-installed condition 1 and effective/design 1 → `structures` NAV +`95,000 × A`.
4. **Net holding-basis NAV change:** `(95,000 − ratePerAcre) × A` per installed acre (between +65,000 and +83,000 per acre at as-new, before any agronomic benefit or storm/decay). Forced basis (0.5): 47,500 − ratePerAcre → still positive against a 30,000 maximum.
5. **Recurring effect:** waterlogging relief (WFPS −0.05 × relief share), trafficability gain up to 0.25, drainage 12 mm/day, blowout/outlet hazards, condition decay 0.015/year.

Because the asset basis is an independent provisional constant (`DEFAULT_TILE_SYSTEM.installCostCentsPerAcre = 95,000`) rather than the price paid, a rational agent can improve NAV by tiling every eligible field at any capacity price in the published band. That is the main economic finding (F-01) and caps any claim of economic realism until reconciled.

## Repeatability / probe plan (not executed)

- Seed `tiling-audit-2026`; default ruleset; `buildStartingState` opening; 365 days + a second year.
- Check: (a) tiling quote rows in `get_machinery_status`/`get_contractor_market` share the same rate and capacity; (b) an immediate hire installs tile and settles cash once; (c) a booking is accepted, settles at Night with +2, and the tile survives to the next year; (d) cancel yields 25% penalty and −3; (e) storm blowout and outlet block reduce effective drainage and repair restores it; (f) a repeated same-week booking after settlement is refused (once F-03 is fixed); (g) NAV before/after the hire equals the expected arithmetic (once F-01 is fixed).

## Summary

- **Technical support:** partial — core loop exists; Medium gaps in nine-week horizon, consumed crew-day persistence, derived geometry/install year, shared-market consistency and tiling alerts; High economic inconsistency in the tile asset basis.
- **Economic viability:** not established. No fixed-seed run was executed; source arithmetic shows a clear NAV arbitrage path that would dominate the service's real economics until F-01 is corrected.
