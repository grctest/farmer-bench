# Tile-drainage installer contractor — FarmBench individual-entity audit

Audit target: the `tiling` custom-hire service ("Tile drainage installation") in `prompts/plan-prompt/contractors-04-tile-drainage-installer.md`.
Re-derived from the current tree on 2026-12-28. Evidence classes are recorded on every material claim: `source-verified`, `committed-artifact`, or `runtime-probed`.

## Verdict

**Fully functional** (post-implementation, 2026-12-31).

- **Technical support:** all twelve findings (F-01 through F-12) are IMPLEMENTED and verified by targeted tests. The advertised nine-week quote/booking scan is now published by one constant (`CONTRACTOR_QUOTE_WEEKS`), settled bookings persist their crew-day drawdown, contractor-installed tile carries the derived waterway/wet-spot geometry and install year, `get_shared_market` shares the booking gate's crew-day computation, pending tiling bookings raise an actionable alert, a below-quote tiling booking is refused, the recorded hire is a `custom_hire` tile-install order, and tiling requires trafficable ground. See the "Implementation status" section of [findings-and-fixes.md](findings-and-fixes.md).
- **Economic result:** the NAV-basis mint (F-01) is removed: the installed tile system now carries the paid per-acre rate as its `installCostCentsPerAcre` basis, so `fieldTileDrainageValueCents` reconciles exactly to the cash debited (holding basis, condition 1). No fixed-seed 365-day run was executed; economic viability remains unprobed rather than disproven.

Runtime probe status: no dispatcher probe was executed. Verification used the acceptance/regression test suite including all previously failing acceptance expectations, which now pass.

### Audit-time verdict (2026-12-28, preserved)

**Partially functional.** The original audit findings are retained below and in [findings-and-fixes.md](findings-and-fixes.md); every one of them is now implemented per the Implementation status section.

- **Technical support:** the core loop exists in source — discrete service id and discovery, 12-crew-day seeded pool, peak-week-38 Gaussian demand, quote curve and 2.5× ceiling, capacity-checked booking, a real persisted tile installation through `installTile` (`contractorTileInstallEffect`), Night settlement, 25% cancellation penalty with −3 standing, +2 honouring, reputation scaling and observation projections. It was partially functional because (a) the advertised nine-week booking scan was only eight weeks in source at audit time, (b) settled bookings did not persist their crew-day drawdown, (c) contractor-installed tile omitted the derived waterway/wet-spot geometry and install year, (d) `get_shared_market` reported capacity that disagreed with the booking gate, and (e) pending tiling bookings produced no actionable alert.
- **Economic result:** at audit time, not runtime-probed; source arithmetic flagged the NAV basis mismatch that F-01 has now fixed.

Runtime probe status at audit time: not performed. All original findings were source-derived or committed-artifact backed.

## Report contents

- [verification.md](verification.md) — evidence classes, anchor checks, method, known limits
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact fixes and positive/negative regressions
- [01-identity-discovery.md](01-identity-discovery.md)
- [02-real-effect.md](02-real-effect.md)
- [03-seasonal-capacity.md](03-seasonal-capacity.md)
- [04-booking-capacity.md](04-booking-capacity.md)
- [05-pricing-reputation.md](05-pricing-reputation.md)
- [06-quality-enabling-gates.md](06-quality-enabling-gates.md)
- [07-cancellation-failures.md](07-cancellation-failures.md)
- [08-fields-machines-staff.md](08-fields-machines-staff.md)
- [09-settlement-nav.md](09-settlement-nav.md)
- [10-standing-reputation.md](10-standing-reputation.md)
- [11-observation-next-tool.md](11-observation-next-tool.md)
- [12-profit-repeatability.md](12-profit-repeatability.md)

## Recorded probe design (not executed)

If a dispatcher probe is authorised later, the fixed parameters recorded for this entity are:

- Seed: `tiling-audit-2026`
- Ruleset: default (no realism overrides; default run config with external labour allowed)
- Opening scenario: `buildStartingState(loadCatalogBundle())` (shipped catalog bundle)
- Horizon: 365 days (1,460 ticks), plus a second-season continuation to check year-boundary persistence
- Planned observations: 9-week tiling quote rows in `get_contractor_market`, immediate and booked tiling hires on a real field, settlement at Night, `get_drainage_status`/`repair_tile` after a storm, `scoreFarmRun` NAV breakdown before/after, and cancellation penalty/standing on a second booking.

## Method

- Read only current `lat.md/` non-test design docs plus `README.md` and `CHANGELOG.md` for design intent, then re-derived every claim from `src/`.
- Checked `TOOL_REGISTRY` → `exportToolSchemas` → `availableToolsForState` → `hireContractorToolEntry.invoke` / `getContractorMarketToolEntry` / `get_machinery_status` / `get_shared_market` → `bookContractor` / `contractorTileInstallEffect` → `settleDueContractorBookings` → `postLedgerEntry` → `scoreFarmRun` → `buildObservation` → `assertStateInvariants`.
- A read-only registry schema projection was used to confirm the provider-visible schema; no dispatcher invocation was executed.
- Severity scale: Critical / High / Medium / Low as defined by the prompt.
