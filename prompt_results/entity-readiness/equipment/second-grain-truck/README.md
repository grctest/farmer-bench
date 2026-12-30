# The second grain truck — individual-entity audit

Audit scope: `grain_truck_second` ("Second grain truck") in FarmBench.

- Prompt: `prompts/plan-prompt/equipment-08-second-grain-truck.md`
- Re-derived from current source: **2026-12-29**
- Seed / ruleset / scenario / horizon for the evidence: `standard` ruleset, canonical opening (`buildStartingState`), 365-day crop year (`DAYS_PER_CROP_YEAR` = 365), fixed-seed dispatcher probe **not run** (no operator authorization; prompt default forbids running the model provider).

## Overall verdict

**Partially functional**

- **Technical support:** the owned second grain truck has a real, distinct catalog identity; a purchase/used/lease acquisition path; a reachable haul work order with per-truck binding, payload/GVW/spring-axle/CDL gates; per-truck wear, service, breakdown, repair, lay-up, cold exposure and sale/auction state; and it is included in invariants and NAV scoring. Several advertised seams are partial or dead: elevator queue wait is quoted but not settled on the owned-truck haul path, road-haul fuel uses the field-geometry distance rather than the route distance, contractor hauling is recorded-only (not a genuine fallback), the truck's `unload_grain`/`transport_machine` capabilities are not reachable as meaningful truck actions, and no per-unit trailer/load-securement configuration exists.
- **Economic result:** **not established.** No fixed-seed 365-day with/without probe was run. Source-derived arithmetic shows an immediate NAV write-down on the used path (2,362,500¢ paid vs 978,750¢ booked resale) and that an owned truck still pays the full commercial freight line (185¢/km/load) in addition to its own fuel, so "the extra capital earns its keep" cannot be asserted from source alone.

## Evidence classes used

| Class | Meaning in this report |
|---|---|
| `source-verified` | Read from the current `src/` and `lat.md/` tree during this audit. |
| `committed-artifact` | A committed test/artifact exists and is cited for context; it was not executed in this pass. |
| `runtime-probed` | Dispatcher or model run; **none** performed. |
| `historical` | Earlier audit reports; not used to establish current status. |

## Stage results (summary)

| # | Stage | Result |
|---|---|---|
| 1 | Identity, catalog and acquisition | Present; used acquisition books a large NAV write-down (F-SGT-04) |
| 2 | Work enabled and compatibility | Present; dual-truck slots and double-booking gate present (F-SGT-05 capabilities, F-SGT-11 payload weight) |
| 3 | Field conditions / wear / fuel | Present; road-haul distance and weather context use the field plan (F-SGT-03) |
| 4 | Settings and calibration | Tyre calibration present per unit; no trailer/load-securement configuration (F-SGT-06) |
| 5 | Operation, capacity, buffers, refuelling | Refuel shared tank present; queue wait is advisory only on owned-truck hauls (F-SGT-01) |
| 6 | Wear, service and breakdown | Present per unit; downtime spec differs from prompt (F-SGT-08) |
| 7 | Repair and parts | Present; express/yard/parts paths and once-only ledger keys |
| 8 | Winter lay-up and cold start | Present per unit; cold exposure cap and risk persisted per truck |
| 9 | Storage/handling interaction | Receiving capacity and drying present; contractor fallback is recorded-only (F-SGT-02) |
| 10 | Resale, auction and NAV | Present; auction age curve differs from prompt's legacy description (F-SGT-10) |
| 11 | Failure modes and recovery | Specific codes present; queue delay and missing fallback remain (F-SGT-01, F-SGT-02) |
| 12 | Profit, invariants, repeatability | Invariants/scoring include both trucks; economics not probed (F-SGT-09) |

## Report files

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [01-identity-catalog-acquisition.md](01-identity-catalog-acquisition.md)
- [02-work-enabled-compatibility.md](02-work-enabled-compatibility.md)
- [03-field-conditions.md](03-field-conditions.md)
- [04-settings-calibration.md](04-settings-calibration.md)
- [05-operation-capacity-refuel.md](05-operation-capacity-refuel.md)
- [06-wear-service-breakdown.md](06-wear-service-breakdown.md)
- [07-repair-parts.md](07-repair-parts.md)
- [08-winter-layup-cold-start.md](08-winter-layup-cold-start.md)
- [09-enterprise-interaction.md](09-enterprise-interaction.md)
- [10-resale-auction-nav.md](10-resale-auction-nav.md)
- [11-failure-modes-recovery.md](11-failure-modes-recovery.md)
- [12-profit-invariants-repeatability.md](12-profit-invariants-repeatability.md)

## Method notes

- All findings are rooted in current source; earlier reports were not treated as evidence.
- No `bun test`, full check chain or live provider run was executed.
- Committed tests at `tests/unit/entity-readiness/equipment-second-grain-truck.test.ts` exist and cover F-SGT-01..08; they are cited as `committed-artifact` only.
- `prior/` and `probes/` were not present in this report folder and were not touched.
