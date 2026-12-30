# Tile-drainage installer contractor — FarmBench individual-entity audit

Audit target: the `tiling` custom-hire service ("Tile drainage installation") in `prompts/plan-prompt/contractors-04-tile-drainage-installer.md`.
Re-derived from the current tree on 2026-12-28. Evidence classes are recorded on every material claim: `source-verified`, `committed-artifact`, or `runtime-probed`.

## Verdict

**Partially functional.**

- **Technical support:** the core loop exists in source — discrete service id and discovery, 12-crew-day seeded pool, peak-week-38 Gaussian demand, quote curve and 2.5× ceiling, capacity-checked booking, a real persisted tile installation through `installTile` (`contractorTileInstallEffect`), Night settlement, 25% cancellation penalty with −3 standing, +2 honouring, reputation scaling and observation projections. It is **partially** functional because (a) the advertised nine-week booking scan is only eight weeks in current source, (b) settled bookings do not persist their crew-day drawdown, (c) contractor-installed tile omits the derived waterway/wet-spot geometry and install year, (d) `get_shared_market` reports capacity that disagrees with the booking gate, and (e) pending tiling bookings produce no actionable alert.
- **Economic result:** **not runtime-probed**. Source arithmetic flags an economic exploit: a contractor tile install charges 12,000–30,000¢/acre (custom-hire curve) but capitalises a `DEFAULT_TILE_SYSTEM` asset valued at 95,000¢/acre in NAV via `fieldTileValueCents`, so a tile hire is immediately NAV-accretive by ~65,000–83,000¢/acre on the holding basis. No fixed-seed 365-day run was executed, so no profitability claim is made.

Runtime probe status: **not performed** (no operator authorization was supplied; the prompt makes a fixed-seed dispatcher probe optional only with explicit authorization). All findings are source-derived or committed-artifact backed. No source, test, catalog, config or `lat.md/` file was modified.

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
