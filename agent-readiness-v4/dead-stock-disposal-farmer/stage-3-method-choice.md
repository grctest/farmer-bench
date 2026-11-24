# Stage 3 — Method choice (v4, seed 1)

**Fix landed (DS-06, partial; DS-11).** `src/farmbench/engine/predation.ts#chooseDisposalMethod:378-403` now checks funds, calls `pay(state, clock, profile.costCents, 'Dead-stock disposal: <method>', 'veterinary')` (`:392-398`), persists `disposalMethod` (`:401`), and returns a real `costCents` (`:402`) — no longer a free preference. The settling tool `husbandry_task task=dispose` now accepts `disposalMethod` (`src/farmbench/tools/registry/animal-care.ts:350`), and the result includes a `disposal` object with `methodCents` (`:344,405,413,495`), closing DS-11's "reports 2500, posts 7500" mismatch by disclosing the method charge separately.

**Residual (DS-06).** The taxonomies are still split: `manage_predation` accepts `render|compost|bury` while `husbandry_task` accepts `renderer|compost` (`animal-care.ts:351-352`), so a `render` choice is not aliased into the settling path. `bury` is still rejected by the settling tool despite being the lower-pathogen option.

**Still-open (DS-09).** Compost still requires a fresh bedding pile (`COMPOST_COLD` at `animal-care.ts:396`) and `src/farmbench/engine/predation.ts#predationRisk` still multiplies kill probability by 1.1 for compost; the advertised cheap method remains a perverse risk trade.

**Agent impact.** Method choice now settles money and is partly unified; the alias and the perverse incentive remain. Source-verified, runtime not re-probed.
