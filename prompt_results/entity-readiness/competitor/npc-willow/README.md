# NPC competitor `npc-willow` - individual-entity readiness audit

Prompt: `prompts/plan-prompt/competitor-04-npc-willow.md`
Target: `prompt_results/entity-readiness/competitor/npc-willow/` (batch manifest routing; the prompt text names the plural `competitors/` folder).
Evidence base: **source-only**. No runtime probe. Persona parameters: seed 42, ruleset `realism_v1`, opening scenario `standard`, horizon 365 days - **not re-run**.

## Overall verdict

**Partially functional.**

- Technical support: the arena is installed and ticked and NPC elevator bookings reach the slot gate and queue cost. But this smallest NPC is individually non-marginal, its contractor share is display-only, and the market clearing it feeds is a readout.
- Economics: **not established** for the farm; the NPC NAV path is deterministic and always positive.

Catalog row (`src/farmbench/catalog/data/competitors/competitors.json:44-56`): Willow Creek Apiary, 60 acres, starting NAV 52,000,000 cents, crew 1, machines 2, contractor capacity 10%, behaviour conservative, crops alfalfa/canola, 500 booked elevator bu/day.

## Findings summary

| Id | Severity | One line |
|---|---|---|
| NW-01 | High | NPC contractor capacity is display-only; `hire_contractor` never consumes the arena share. |
| NW-02 | High | Shared-market clearing is computed only in `get_competitors`; no settlement consumes the NPC basis. |
| NW-03 | High | The shared elevator is saturated; removing npc-willow changes nothing (the remaining 110% still caps at 5,000), and slot `ownerId` is cosmetic. |
| NW-04 | Medium | NPC NAV has no downside path; relative-NAV pressure grows monotonically. |
| NW-05 | Medium | Two arena models (engine vs runner) drive rows and ranking differently. |
| NW-06 | Low | `get_competitors` is read-only with no full-queue refusal. |
| NW-07 | Low | `starting_parcel_ids` is validated but unused. |
| NW-08 | Low | A cancelled delivery leaves a phantom farm reservation on the slot. |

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
