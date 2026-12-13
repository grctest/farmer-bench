# NPC competitor `npc-orchard` - individual-entity readiness audit

Prompt: `prompts/plan-prompt/competitor-02-npc-orchard.md`
Target: `prompt_results/entity-readiness/competitor/npc-orchard/` (batch manifest routing; the prompt text names the plural `competitors/` folder).
Evidence base: **source-only**. No runtime probe. Persona parameters: seed 42, ruleset `realism_v1`, opening scenario `standard`, horizon 365 days - **not re-run**.

## Overall verdict

**Partially functional.**

- Technical support: the arena is installed and ticked, and NPC elevator bookings reach the slot gate and queue cost. But this NPC's declared capacity is non-marginal (the other three already saturate the shared elevator), its contractor share is display-only, and the market clearing it feeds is a readout.
- Economics: **not established** for the farm; the NPC NAV path is deterministic and always positive.

Catalog row (`src/farmbench/catalog/data/competitors/competitors.json:18-30`): Orchard Ridge, 180 acres, starting NAV 165,000,000 cents, crew 2, machines 3, contractor capacity 20%, behaviour balanced, crops pumpkin/corn early, 1,000 booked elevator bu/day.

## Findings summary

| Id | Severity | One line |
|---|---|---|
| NO-01 | High | NPC contractor capacity is display-only; `hire_contractor` never consumes the arena share. |
| NO-02 | High | Shared-market clearing is computed only in `get_competitors`; no settlement consumes the NPC basis. |
| NO-03 | High | The shared elevator is saturated; removing npc-orchard changes nothing (the remaining 100% still caps at 5,000 bu), and slot `ownerId` is cosmetic. |
| NO-04 | Medium | NPC NAV has no downside path; relative-NAV pressure grows monotonically. |
| NO-05 | Medium | Two arena models (engine vs runner) drive rows and ranking differently. |
| NO-06 | Low | `get_competitors` is read-only with no full-queue refusal or enabling tool. |
| NO-07 | Low | `starting_parcel_ids` is validated but unused; all NPCs name the same parcel. |
| NO-08 | Low | A cancelled delivery leaves a phantom farm reservation on the slot for up to seven days. |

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
