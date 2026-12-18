# `npc-hansen` - FarmBench individual-entity audit

Audit of the catalogued neighbouring competitor **`npc-hansen`** (Hansen Family Farm) as one entity of the shared competitor arena: does it act as a live, priced constraint on elevator slots and contractor capacity, or is it a decorative competitor row?

**Fixed context (recorded, not probed):** seed `1`; ruleset `realism_v1` (sole ruleset); opening scenario `standard` (`CANONICAL_OPENING_ID`), standard difficulty, full observability, individual livestock detail, 1 m zones/grid; horizon 365 days / 1 crop year / 1,460 ticks.

**Evidence:** source-only audit. No tests, no check chain and no live model provider were run; no runtime probe was authorized. Claims are labelled *source-verified*, *committed-artifact*, *runtime-probed* (none) or *historical*.

## Overall verdict: Partially functional

- **Technical result: Partially functional.** `npc-hansen` is exposed once through the catalog and `get_competitors`, reachable in every phase, advanced by a real `TickSystem` in canonical order with per-day idempotency, and its capacity lever reaches the score. But the shared-capacity allocation is pathological (the NPCs saturate every elevator slot), the farm-slot mirror drifts, and the contractor share never reaches the booking authority.
- **Economic result: not viable as designed.** The arena imposes a permanent shared-elevator blockade (no same-day booking at the 5,000-bu elevator), a constant -20 bps NAV drag applied to both scoring bases, and uncapped NPC NAV compounding with no cost model; the farm receives no offsetting income or competitive reward.

**Finding counts:** Critical 1, High 3, Medium 4, Low 6.

## Three most important findings

1. **NH-07 (Critical)** - four competitors declare 120% of one elevator day; `elevatorSlots` clamps to 5,000 = the receiver's full capacity, so `schedule_delivery`, `scheduleHaulBooking` (`sell_spot scheduleHaul`) and `haul_load` are refused at the shared elevator every day.
2. **NH-09 (High)** - the NPC contractor/labour share is applied only in `get_competitors`' display (45.45%); `bookContractor` and `get_shared_market` ignore it, so the advertised shared capacity never binds.
3. **NH-10 (High)** - `farmBookedUnits` is increment-only and the invariant does not bound `bookedUnits + farmBookedUnits <= capacityUnits`, so slot state can drift into a double-booked window.

## Stage documents

| Stage | Document | Verdict | Main findings |
|---|---|---|---|
| 1 | [Catalog identity](stage-01-catalog-identity.md) | Fully functional (Low drift) | NH-17, NH-20 |
| 2 | [Live arena](stage-02-live-arena.md) | Fully functional technically | NH-12, NH-15, NH-18 |
| 3 | [Public view versus real slots](stage-03-public-view-slots.md) | Not functional | NH-07, NH-08, NH-09, NH-10, NH-13, NH-14, NH-19 |
| 4 | [Scoring effect](stage-04-scoring-effect.md) | Partially functional | NH-11 |
| 5 | [Reachability](stage-05-reachability.md) | Partially functional | NH-16, NH-09 |

## Findings and evidence

- [findings-and-fixes.md](findings-and-fixes.md) - all 14 findings ranked, each with the exact file/symbol fix and a positive and negative regression scenario.
- [verification.md](verification.md) - fixed context, method, evidence classes, verification matrix, and what this audit does **not** establish.

## Entity facts used (seed `1`)

- Catalog row: 640 acres, `starting_nav_cents` 420,000,000, crops corn/soybean/winter wheat, crew 3, 6 machines, contractor capacity 35%, `conservative`, provenance estimate/low.
- Opening (source-derived arithmetic, not probed): jitter `0.319065`; NAV `422,680,142` cents; standing `52`; cash `92,989,631` cents.
- Shared elevator: Hansen books `1,750` of a `6,000`-unit NPC total against a `5,000`-unit daily capacity.
