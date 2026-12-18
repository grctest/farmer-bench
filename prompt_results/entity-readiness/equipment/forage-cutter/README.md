# The forage cutter/mower (`forage_cutter`) — entity-readiness audit

**Overall verdict: Partially functional**

| Result | Summary |
|---|---|
| Technical support | **Partially functional.** The catalog identity, four operations, exact `[alfalfa, cover_mix]` scope, buy/lease/lead path, scope-gated work orders, weather-conditioned wear and fuel, service/breakdown/repair, lay-up and cold-start, resale/auction/NAV, and recovery are source-wired. Two open gaps remain: the mower-setting calibration consequence has no public writer and is not disclosed before cutting (High), and full storage blocks bale intake rather than the mow/rake order (Medium). |
| Economic viability | **Not verifiable.** No fixed-seed 365-day dispatcher run was executed. Source arithmetic confirms the 1.08 early-cut premium, the 0.85 rain haircut and the intentional loss-making used-resale basis, but cannot establish that owning or hiring this cutter is profitable under any seed. |

One machine entity: `forage_cutter`, "Forage cutter/mower", tractor-mounted T1 mower; `required_power_hp` 75, `working_width_m` 4.6, `acres_per_hour` 5.5, four capabilities `harvest`/`terminate_cover`/`mow_forage`/`rake_forage`, exact crop scope `[alfalfa, cover_mix]`, purchase 1,200,000¢ / used 630,000¢ / lease 27,000¢ per month, 7-day new lead, absent from the opening fleet. No runtime probe was performed.

## Audit persona (declared, not executed)

| Field | Value |
|---|---|
| Seed | **42** (fixed; deliberately not seed 1) |
| Ruleset | **standard** (the shipped single-ruleset mode) |
| Opening scenario | Shipped default farm: `utility_tractor_75` (75 hp, condition 65) plus the opening fleet; **no** `forage_cutter` in the fleet, so acquisition must be exercised. |
| Horizon | **365 days / one crop year** (four phases/day, 1,460 ticks) |
| Evidence actually collected | Static source reads and committed catalog literals only. No dispatcher or model call was run under this persona; runtime behaviour is **not re-probed** and no seed-42 profitability claim is made. |

## Findings by severity

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 (FG-MOWER-SETTINGS) |
| Medium | 1 (FG-FORAGE-STORAGE) |
| Low | 1 (FG-WINDROW-WIDTH) |

## Stage index (one document per prompt section-3 stage)

| # | Stage document | Stage verdict |
|---|---|---|
| 1 | [Identity, catalog and discovery](01-identity-catalog-discovery.md) | Fully functional |
| 2 | [Acquisition: cash, lease, lead time, used condition](02-acquisition-cash-lease-lead-used.md) | Fully functional |
| 3 | [Work enabled, crop scope and compatibility](03-work-enabled-crop-scope-compatibility.md) | Fully functional |
| 4 | [Best and worst field conditions](04-field-conditions.md) | Fully functional |
| 5 | [Settings and calibration: best and worst](05-settings-calibration.md) | **Partially functional** |
| 6 | [Operation, capacity, buffers and refuel](06-operation-capacity-buffers-refuel.md) | Fully functional |
| 7 | [Wear, service and breakdown](07-wear-service-breakdown.md) | Fully functional |
| 8 | [Repair and parts](08-repair-parts.md) | Fully functional |
| 9 | [Winter lay-up and cold start](09-winter-layup-cold-start.md) | Fully functional |
| 10 | [Interaction with the crop and enterprise served](10-crop-enterprise-interaction.md) | **Partially functional** |
| 11 | [Resale, auction and NAV](11-resale-auction-nav.md) | Fully functional |
| 12 | [Failure modes and recovery](12-failure-modes-recovery.md) | Fully functional |
| 13 | [Profit, invariants and repeatability](13-profit-invariants-repeatability.md) | Not verifiable |

## Companion documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact file/symbol fixes and paired regression scenarios.
- [verification.md](verification.md) — evidence classes, inspected sources, declared persona, probes, limits, and "Resolved since prior audit".
