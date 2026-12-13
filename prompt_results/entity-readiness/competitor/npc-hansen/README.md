# NPC competitor `npc-hansen` - individual-entity readiness audit

Prompt: `prompts/plan-prompt/competitor-01-npc-hansen.md`
Target: `prompt_results/entity-readiness/competitor/npc-hansen/` (batch manifest routing; the prompt text names the plural `competitors/` folder).
Evidence base: **source-only**. No runtime probe. Persona parameters: seed 42, ruleset `realism_v1`, opening scenario `standard`, horizon 365 days - **not re-run**.

## Overall verdict

**Partially functional.**

- Technical support: the arena is installed at run open, advances on the canonical tick, and its elevator bookings reach real queue cost and the delivery-slot gate. But the NPC's individual identity is mostly decorative: the four competitors together saturate the shared elevator every day, its contractor capacity is a readout that the real contractor booking engine never consumes, and the shared-market clearing price is computed only for display.
- Economics: **not established** for the farm; the NPC's own NAV path is deterministic and monotonically increasing.

Catalog row (`src/farmbench/catalog/data/competitors/competitors.json:5-17`): Hansen Family Farm, 640 acres, starting NAV 420,000,000 cents, crew 3, machines 6, contractor capacity 35%, behaviour conservative, crops corn/soybean/winter wheat, 1,750 booked elevator bu/day.

## Findings summary

| Id | Severity | One line |
|---|---|---|
| NH-01 | High | NPC contractor capacity is display-only: `shareArenaCapacity` is called only by the read-only `get_competitors`; `hire_contractor` books from an independent pool that never sees the NPC share. |
| NH-02 | High | Shared-market clearing (`clearSharedMarket`) is computed only in `get_competitors`; no sale price or settlement consumes NPC supply or the local basis it derives. |
| NH-03 | High | The shared elevator is saturated every day (four NPC shares sum to 120%, capped at the 5,000 bu/day receiving band), so no single NPC has a distinguishable priced effect and the per-slot `ownerId` attribution is cosmetic. |
| NH-04 | Medium | NPC NAV has no downside path: every daily return is positive, so the relative-NAV pressure grows monotonically and is insensitive to farm performance. |
| NH-05 | Medium | Two parallel arena models (persisted engine arena vs in-memory runner arena) compute different NPC NAV paths; only the runner one feeds the relative-NAV and clearing readouts. |
| NH-06 | Low | `get_competitors` is read-only with no refusal or enabling tool for a full queue. |
| NH-07 | Low | `starting_parcel_ids` is validated but never used; all four NPCs name the same parcel. |
| NH-08 | Low | A cancelled delivery leaves `farmBookedUnits` on the elevator slot until the 7-day window rotates. |

Full detail: [findings-and-fixes.md](findings-and-fixes.md). Method: [verification.md](verification.md).

## Stage index

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Catalog identity | Fully functional | [stage-01-catalog-identity.md](stage-01-catalog-identity.md) |
| 2 | Live arena | Fully functional | [stage-02-live-arena.md](stage-02-live-arena.md) |
| 3 | Public view versus real slots | Partially functional | [stage-03-public-view-vs-slots.md](stage-03-public-view-vs-slots.md) |
| 4 | Scoring effect | Partially functional | [stage-04-scoring-effect.md](stage-04-scoring-effect.md) |
| 5 | Reachability | Partially functional | [stage-05-reachability.md](stage-05-reachability.md) |

Counts: Critical 0, High 3, Medium 2, Low 3.
