# The grain-header operator (`grain_header_20ft`) — entity-readiness audit

**Overall verdict: Partially functional**

| Result | Summary |
|---|---|
| Technical support | The 6.1 m / 8 kph combine header is a distinct catalog entry with a live acquire → configure → work-order → loss → storage → wear/repair → lay-up → resale/auction loop. Every named engine helper has a live caller. One ownership guard is missing on the **activation** path, so a header that was never bought or delivered can be bound to a work order. |
| Economic viability | **Not established.** No fixed-seed 365-day harvest was executed (runtime probe skipped by operator instruction). Source arithmetic shows a 1,470,000¢ used purchase mints a 609,000¢ resale (≈59% instant NAV drop), and the header's own rated 8 kph cut is priced inconsistently across the two loss authorities. |

**Entity under audit:** `grain_header_20ft` ("Grain header (20 ft)"), catalog `kind: header`, `mount: combine`, `working_width_m: 6.1`, `working_speed_kph: 8`, crop scope `soybean / winter_wheat / oats / barley / canola / dry_bean`, new 2,800,000¢ / used 1,470,000¢ / lease 63,000¢ per month, `lead_time_days: 7`. Opening fleet row: condition 60, catalog resale anchor 800,000¢ (`src/farmbench/catalog/data/equipment.json`).

**Persona / evidence posture (recorded once, applies to every stage document):**

- Fixed seed (notional, no run executed): `grain-header-20ft-audit-2026`
- Ruleset: `standard`; opening scenario: standing small-grain farm, opening fleet header at condition 60; horizon: one 365-day crop year (1,460 ticks), with a second season (`yearIndex: 1`) considered for durability.
- **No runtime probe was performed.** The optional fixed-seed public-dispatcher probe was skipped per operator instruction; runtime behavior was not re-probed. All claims are labelled **source-verified**, **committed-artifact**, or **historical**; none claim dispatcher success.

## Stage index

| # | Stage document | Verdict |
|---|---|---|
| 1 | [Identity, catalog and acquisition](01-identity-catalog-acquisition.md) | Fully functional |
| 2 | [Capability and compatibility](02-work-enabled-compatibility.md) | Partially functional |
| 3 | [Best and worst field conditions](03-field-conditions.md) | Fully functional |
| 4 | [Settings and calibration](04-settings-calibration.md) | Partially functional |
| 5 | [Operation and capacity](05-operation-capacity-refuel.md) | Fully functional |
| 6 | [Wear, service and breakdown](06-wear-service-breakdown.md) | Fully functional |
| 7 | [Repair and parts](07-repair-parts.md) | Fully functional |
| 8 | [Winter, cold and storm exposure](08-winter-layup-cold-start.md) | Fully functional |
| 9 | [Interaction with crops, livestock and storage](09-enterprise-interaction.md) | Fully functional |
| 10 | [Resale, auction and NAV](10-resale-auction-nav.md) | Fully functional |
| 11 | [Failure modes and recovery](11-failure-modes-recovery.md) | Fully functional |
| 12 | [Profit, invariants and repeatability](12-profit-invariants-repeatability.md) | Not verifiable |

## Companion documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact file/symbol fixes, paired regression scenarios, and "Resolved since prior audit".
- [verification.md](verification.md) — evidence classes, sources inspected, probes (none) and limits.
