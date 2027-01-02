# The second grain truck — individual-entity audit

Audit scope: `grain_truck_second` ("Second grain truck") in FarmBench.

- Prompt: `prompts/plan-prompt/equipment-08-second-grain-truck.md`
- Re-derived from current source: **2026-12-29**; remediation pass **2027-01-02**
- Seed / ruleset / scenario / horizon for the evidence: `standard` ruleset, canonical opening (`buildStartingState`), 365-day crop year (`DAYS_PER_CROP_YEAR` = 365), fixed-seed dispatcher probe **not run** (no operator authorization; prompt default forbids running the model provider).

## Overall verdict

**Functional (remediation pass, 2027-01-02)**

- **Technical support:** the owned second grain truck has a real, distinct catalog identity; a purchase/used/lease acquisition path; a reachable haul work order with per-truck binding, payload/GVW/spring-axle/CDL gates; per-truck wear, service, breakdown, repair, lay-up, cold exposure and sale/auction state; and it is included in invariants and NAV scoring. Every audit seam is now live: elevator queue wait is quoted, carried on the haul order and settled once as an idle debit; road-haul fuel uses the buyer-route distance; contractor hauling moves grain as a genuine fallback; `unload_grain` executes on the truck cargo bed and `transport_machine` is a schedulable operation; trailer configuration persists per unit and tightens the load caps; used acquisition books NAV on the paid-price basis; payload compliance weighs the crop test weight; breakdown downtime widens below condition 20; legacy auction-age constants are removed.
- **Economic result:** **not established by simulation.** No fixed-seed 365-day with/without probe was run. Source-derived arithmetic now shows the used path only loses the 25% used-sale haircut at acquisition (2,362,500¢ paid, 1,771,875¢ booked resale) instead of a 1.38M¢ cliff. The `haul_load` 185¢/km/load line is explicitly a commercial transport/driver charge that applies to owned and hired trucks alike (it is not waived by ownership; ownership buys throughput and burns fuel on top), so "the extra capital earns its keep" still needs a fixed-seed probe and is not asserted here.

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
| 1 | Identity, catalog and acquisition | Present; used acquisition books NAV at the paid-price basis after the sale haircut (F-SGT-04) |
| 2 | Work enabled and compatibility | Present; dual-truck slots, double-booking gate, crop test-weight payload gate (F-SGT-05, F-SGT-11) |
| 3 | Field conditions / wear / fuel | Present; road-haul fuel uses the buyer-route distance (F-SGT-03) |
| 4 | Settings and calibration | Tyre calibration + per-unit trailer configuration persisted and read by the gates (F-SGT-06) |
| 5 | Operation, capacity, buffers, refuelling | Refuel shared tank present; queue idle settled once on owned-truck hauls (F-SGT-01) |
| 6 | Wear, service and breakdown | Present per unit; breakdown downtime widens below condition 20 (F-SGT-08) |
| 7 | Repair and parts | Present; express/yard/parts paths and once-only ledger keys |
| 8 | Winter lay-up and cold start | Present per unit; cold exposure cap and risk persisted per truck |
| 9 | Storage/handling interaction | Receiving capacity and drying present; contractor hauling moves grain as a real fallback (F-SGT-02) |
| 10 | Resale, auction and NAV | Present; single `appraisalResaleCents` path, legacy auction-age constants removed (F-SGT-10) |
| 11 | Failure modes and recovery | Specific codes present; queue idle posts and contractor fallback reaches settlement (F-SGT-01, F-SGT-02) |
| 12 | Profit, invariants, repeatability | Invariants/scoring include both trucks; haul binding authorities documented; economics not simulated (F-SGT-07, F-SGT-09) |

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
- Audit pass (2026-12-29): no `bun test`, full check chain or live provider run was executed.
- Remediation pass (2027-01-02): the committed acceptance test `tests/unit/entity-readiness/equipment-second-grain-truck.test.ts` was repaired and extended to 25 tests covering every finding (F-SGT-01..11); targeted `bun test` runs recorded in [findings-and-fixes.md](findings-and-fixes.md) all pass. The full check chain, whole-repo typecheck and live provider run were still not executed (per task limits).
- `prior/` and `probes/` were not present in this report folder and were not touched.
