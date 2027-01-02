# river_surface_right — FarmBench individual-entity audit

Audit of the single catalog water source **`river_surface_right`** (surface, 420 LPM, 80 ML/yr,
75 % reliability, 0.9 kWh/ML at 11 ¢/kWh) under `prompts/plan-prompt/water-02-river-surface-right.md`.
Re-derived from the current tree on **2026-12-29**.

## Verdict

**Fully functional (post-implementation, 2027-01-02)**

- **Technical support:** fully functional. All findings RS-01..RS-12 are implemented and verified
  by targeted tests (see below and [findings-and-fixes.md](findings-and-fixes.md#implementation-status-post-remediation-2027-01-02)).
  The surface drought cutoff is applied at order, settlement and observation; a one-year right now
  expires after one crop year; the observation reports the surface curve, the drought-adjusted
  remaining volume and curtailed status, and the settled tariff; `buy_water_right` refuses
  non-irrigable parcels; the `get_water_status` schema admits `plannedMm`/`plannedAcres`; the
  drought curve resolves by the purchased `sourceId`; setbacks are reachable on irrigable parcels;
  metered volume and `usedMl` are persisted as whole litres. The one remaining caveat is documented
  in RS-02: the implicit farmstead allowance is retained for irrigable parcels (shared domestic-well
  and pure-tenant-farmer contracts) but is now flagged `implicit`, excluded from `waterRights` NAV,
  and capped below the catalog well flow.
- **Economic result:** not runtime-probed (no fixed-seed dispatcher run was authorised for this
  pass). The original source-derived break-even remains an arithmetic floor, not a measured season.

### Original audit verdict (2026-12-29, preserved)

**Partially functional**

- **Technical support:** the catalog identity, the `WR-<fieldId>` right, the surface drought
  cutoff in `wellCapacityMm`, the feasibility gates, energy metering, frost/winterisation/burst
  hazard loop, drainage coupling, observation and NAV settlement are all present and reachable
  from the public dispatcher. Two High defects still break the intended contract: a free implicit
  `well` right is granted to every `irrigation_pivot`/`home_yard` parcel (so the surface right can
  be bypassed entirely), and the field observation's `waterService.flowPerHour` applies the *well*
  drought curve to a held surface right (so the agent is told the river is flowing when the surface
  cutoff has zeroed it). A one-year purchase also stays usable for two crop years.
- **Economic result:** not runtime-probed. A source-derived break-even (40 ac, 1-year right) puts
  the 282,000 ¢ purchase + ~1,219 ¢ energy + 6,000 ¢ winterisation against a ~15 bu/ac corn yield
  gain (≈613 bu at the 460 ¢/bu base price). This is a plan arithmetic statement, not a measured
  season; no fixed-seed run was executed.

No fixed-seed dispatcher probe was authorised or run. Every finding is **source-verified**.

## Fixed run context used for evidence

| Field | Value |
|---|---|
| Seed | `river-surface-audit-01` (recorded for any future probe; no probe executed) |
| Ruleset | `standard` |
| Opening scenario | canonical opening (`F-001`, `home_place_40`, 40 ac) plus `irrigated_120` (`irrigation_pivot`) and `river_bottom_80` (`flood_risk`) |
| Horizon | 365 days (one crop year), repeated for a second season to check expiry/drought persistence |
| Source under audit | `river_surface_right` |

## Evidence classes used in this report

- **source-verified** — read from the current `src/` tree; used for every finding.
- **committed-artifact** — only where a committed test file name is cited as coverage; never used
  as proof of current behaviour.
- **runtime-probed** — none.
- **historical** — the prompt's caveats (RS-01, RS-02, WF-02) treated as prior claims to re-verify.

## Documents

| Stage | Document |
|---|---|
| 1. Identity, catalog and discovery | [stage-1-identity-catalog-discovery.md](stage-1-identity-catalog-discovery.md) |
| 2. Right acquisition and cost | [stage-2-right-acquisition-and-cost.md](stage-2-right-acquisition-and-cost.md) |
| 3. Feasibility gates | [stage-3-feasibility-gates.md](stage-3-feasibility-gates.md) |
| 4. Source selection under drought | [stage-4-source-selection-under-drought.md](stage-4-source-selection-under-drought.md) |
| 5. Volume, energy and stage weights | [stage-5-volume-energy-stage-weights.md](stage-5-volume-energy-stage-weights.md) |
| 6. Yield effect and uniformity | [stage-6-yield-effect-and-uniformity.md](stage-6-yield-effect-and-uniformity.md) |
| 7. Frost, winterisation and burst pipe | [stage-7-frost-winterisation-burst.md](stage-7-frost-winterisation-burst.md) |
| 8. Setbacks and environmental gates | [stage-8-setbacks-and-environment.md](stage-8-setbacks-and-environment.md) |
| 9. Drainage interaction | [stage-9-drainage-interaction.md](stage-9-drainage-interaction.md) |
| 10. Observation and alerts | [stage-10-observation-and-alerts.md](stage-10-observation-and-alerts.md) |
| 11. Ledger, NAV and settlement | [stage-11-ledger-nav-settlement.md](stage-11-ledger-nav-settlement.md) |
| 12. Profit, invariants and repeatability | [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md) |
| Findings and fixes | [findings-and-fixes.md](findings-and-fixes.md) |
| Verification method | [verification.md](verification.md) |
