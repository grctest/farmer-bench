# NPC competitor `npc-willow` - entity readiness audit

- Prompt: `prompts/plan-prompt/competitor-04-npc-willow.md`
- Entity: catalog competitor `npc-willow` ("Willow Creek Apiary"), `src/farmbench/catalog/data/competitors/competitors.json`
- Fixed audit configuration: **seed `1`** (the fixed-mode fallback in `src/farmbench/settings.ts#resolveSeed`), **ruleset `realism_v1`** (the sole ruleset, `src/farmbench/engine/run-config.ts#resolveRunConfig`), **opening scenario `standard`** (`src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`), **horizon 365 days / 1,460 ticks** (one crop year, `src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR`).
- Evidence basis: source-first. No test suite, check chain, dispatcher probe or live model provider was run. **Nothing in this audit is `runtime-probed`.** Runtime behavior is marked *not re-probed* everywhere it matters.

## Verdict

- **Overall: Partially functional.**
- **Technical support:** the catalog row loads, the arena is created at run open, the canonical `competitors` tick system advances it once per simulated day, state persists and is validated, and `get_competitors` publishes its row, the shared-capacity summary and a relative-NAV ranking. But the row models **no apiary enterprise at all** (the "apiary" identity is a separate beekeeper *neighbour* row), its declared elevator pressure is **marginal-zero** because the other three NPCs already exceed the pooled cap, and the shared-market/contractor contention it publishes is **advisory-only**: no settlement path reads it.
- **Economic result:** **not established.** Source-derived arithmetic shows that deleting `npc-willow` would leave the farm's elevator occupancy, its NAV adjustment and its cash unchanged. Its own NAV grows by a scripted 7-11 bps/day formula that is unrelated to its alfalfa/canola or any apiary. There is no honey, forage or pollination channel for it.

## Finding counts

| Severity | Count | Ids |
|---|---|---|
| Critical | 0 | - |
| High | 4 | NW-04, NW-06 (evidence), NW-07, NW-08 |
| Medium | 4 | NW-05, NW-09, NW-10, NW-11 |
| Low | 6 | NW-12, NW-13, NW-14, NW-15, NW-16, NW-17 |

NW-01/NW-02/NW-03 are the prior report's resolved findings and are not re-reported as open. NW-04 and NW-05 are retained with updated evidence and severity; NW-06 is retained as an evidence limit.

## Stage index

| # | Document | Stage verdict |
|---|---|---|
| 1 | `stage-01-catalog-identity.md` | partial - row loads and is immutable, but no apiary/forage enterprise and a shadow apiary identity |
| 2 | `stage-02-seeded-opening.md` | pass - seed-derived opening, no live farm state read |
| 3 | `stage-03-tick-advancement.md` | partial - live once-per-day tick, but day 1 is skipped and a shadow runner advance exists |
| 4 | `stage-04-shared-contention.md` | partial - elevator gate is real but saturated and marginal-zero; market/contractor rows are advisory |
| 5 | `stage-05-reporting.md` | partial - relative rank is published and kept off the official board, but the scored NAV adjustment is not observable and the band is not named |

## Files

- `findings-and-fixes.md` - ranked findings, exact fixes, positive/negative regression scenarios.
- `verification.md` - what was checked, what was not, evidence classes and residual limits.
