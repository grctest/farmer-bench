# The grain truck + trailer (25 short tons) (`grain_truck_25t`) — entity readiness audit

**Overall verdict: Partially functional**

| Result | Determination |
|---|---|
| Technical support | The core owned-truck loop is source-wired end to end: single catalog row and registry entries; buy/used/lease with 7-day lead; payload/GVW/spring-axle/CDL gates; distance fuel and 5 L reserve; wear/service/breakdown/repair/lay-up at Night; elevator receipt and settlement; resale/auction/NAV; specific non-destructive rejections. Three economics/scope gaps remain open: one-way haul distance, fixed 56 lb/bu payload weight, and unposted elevator idle. |
| Economic viability | **Not established.** No fixed-seed 365-day dispatcher run was executed (operator forbids runtime probes and tests). Source arithmetic shows the opening truck is carried at 165,000c NAV (not the 2,200,000c catalog anchor) and that every load is under-charged for fuel/freight and idle; neither proves a profitable season. |

One machine entity: `grain_truck_25t`, tier T1, 80 kph, 0.35 L/km, 300 L tank, 25-short-ton payload, catalog capabilities `haul`/`unload_grain`/`transport_machine`; opening fleet condition 60, 6,500 engine hours, 2,200,000c catalog resale anchor. Elevators, bins, dryer and buyers are in scope only as the truck's receiving chain. Contractor hauling is capacity only.

**Evidence classes used:** source-verified (current `src/`), committed-artifact (`equipment.json`, `grain-handling.json`, `receiving.json`), historical (prior audit / changelog). No runtime-probed claims.

**Probe status:** no dispatcher probe, no `bun test`, no live model provider. Every dynamic path is marked **not re-probed**; only source registration, wiring and arithmetic are asserted.

**Findings:** High 2 · Medium 4 · Low 4 (10 open). Resolved since prior audit: 8 (see [findings-and-fixes.md](findings-and-fixes.md#resolved-since-prior-audit)).

## Stage index

| # | Stage document | Stage verdict | Main gap |
|---|---|---|---|
| 1 | [Identity, catalog and acquisition](01-identity-catalog-acquisition.md) | Fully functional | — |
| 2 | [Work enabled and compatibility](02-work-enabled-compatibility.md) | Partially functional | `unload_grain` advertised but not executable on the truck; fixed 56 lb/bu payload basis |
| 3 | [Best and worst field conditions](03-field-conditions.md) | Fully functional | — |
| 4 | [Settings and calibration](04-settings-calibration.md) | Partially functional | tyre-calibration uplift bypassed on road hauls |
| 5 | [Operation, capacity, buffers and refuelling](05-operation-capacity-refuel.md) | Fully functional | one-way haul distance under-charges fuel/freight |
| 6 | [Wear, service and breakdown](06-wear-service-breakdown.md) | Fully functional | readiness-day formula differs from published 2/5-day statement |
| 7 | [Repair and parts](07-repair-parts.md) | Fully functional | — |
| 8 | [Winter lay-up and cold start](08-winter-layup-cold-start.md) | Fully functional | annual cold-exposure cap now present (resolved) |
| 9 | [Interaction with the enterprise it serves](09-enterprise-interaction.md) | Partially functional | contractor haul is recorded-only, not a grain-moving fallback; queue idle unposted |
| 10 | [Resale, auction and NAV value](10-resale-auction-nav.md) | Fully functional | opening NAV now recomputed (resolved); direct-sale vs auction bases differ by design |
| 11 | [Failure modes and recovery](11-failure-modes-recovery.md) | Fully functional | CDL out-of-exemption path unreachable with published destinations |
| 12 | [Profit, invariants and repeatability](12-profit-invariants-repeatability.md) | Not verifiable | no runtime run; unit/round-trip and idle undercharges |

## Companion documents

- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, exact file/symbol fixes, paired regression scenarios, and resolved-since-prior-audit list.
- [verification.md](verification.md) — evidence classes, corpus and source inspected, probe status and limits.

Back to the [pack index](README.md).
