# NPC competitor `npc-hansen` - entity readiness audit

- Prompt: `prompts/plan-prompt/competitor-01-npc-hansen.md`
- Catalog row (committed-artifact): Hansen Family Farm, 640 ac, NAV 4,200,000.00, crew 3, 6 machines, 35% contractor capacity, conservative, estimate/low provenance.
- Evidence basis: source-first; no runtime probe, test or provider. Nothing here is **runtime-probed**.

## Verdict

- **Overall: Partially functional.**
- **Technical support:** the NPC is a live arena entity: catalog identity, seeded opening economics, tick advancement, shared elevator/contractor capacity and relative-NAV reporting all resolve to live symbols. Remaining items are Low naming/scope caveats.
- **Economic viability:** not established.

## Stage index

| # | Document | Verdict |
|---|---|---|
| 1 | `stage-01-catalog-identity.md` | pass |
| 2 | `stage-02-live-arena.md` | pass |
| 3 | `stage-03-public-view-slots.md` | partial |
| 4 | `stage-04-scoring-effect.md` | pass (wiring) |
| 5 | `stage-05-reachability.md` | partial |
