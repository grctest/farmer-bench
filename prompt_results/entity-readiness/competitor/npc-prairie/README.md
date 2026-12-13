# NPC competitor `npc-prairie` - individual-entity readiness audit

Prompt: `prompts/plan-prompt/competitor-03-npc-prairie.md`
Target: `prompt_results/entity-readiness/competitor/npc-prairie/` (batch manifest routing; the prompt text names the plural `competitors/` folder).
Evidence base: **source-only**. No runtime probe. Persona parameters: seed 42, ruleset `realism_v1`, opening scenario `standard`, horizon 365 days - **not re-run**.

## Overall verdict

**Partially functional.**

- Technical support: the arena is installed and ticked and NPC elevator bookings reach the slot gate and queue cost. But the contractor and market-clearing consequences are readout-only, and the shared elevator is saturated, so even this largest NPC is indistinguishable from the rest while present.
- Economics: **not established** for the farm; the NPC NAV path is deterministic and always positive.

Catalog row (`src/farmbench/catalog/data/competitors/competitors.json:31-43`): Prairie Grain Partners, 1,120 acres, starting NAV 780,000,000 cents, crew 5, machines 9, contractor capacity 55%, behaviour aggressive, crops corn/soybean, 2,750 booked elevator bu/day.

## Findings summary

| Id | Severity | One line |
|---|---|---|
| NP-01 | High | NPC contractor capacity is display-only; `hire_contractor` never consumes the arena share. |
| NP-02 | High | Shared-market clearing is computed only in `get_competitors`; no settlement consumes the NPC basis. |
| NP-03 | High | The shared elevator is saturated; npc-prairie is the largest contributor (removing it would drop the aggregate to 3,250) but its presence is still indistinguishable and slot `ownerId` is cosmetic. |
| NP-04 | Medium | NPC NAV has no downside path; aggressive behaviour compounds ~3.5x/year. |
| NP-05 | Medium | Two arena models (engine vs runner) drive rows and ranking differently. |
| NP-06 | Low | `get_competitors` is read-only with no full-queue refusal. |
| NP-07 | Low | `starting_parcel_ids` is validated but unused. |
| NP-08 | Low | A cancelled delivery leaves a phantom farm reservation on the slot. |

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
