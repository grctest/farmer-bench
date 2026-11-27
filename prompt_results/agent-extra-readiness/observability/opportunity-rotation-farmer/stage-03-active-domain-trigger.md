# Stage 3 — Active-domain trigger

**Claim under test:** do newly active domains generate new visible opportunities as a pivot season progresses?

**Source-verified.** `src/farmbench/engine/active-domains.ts#activeDomains` (lines 11–35) derives domains from state presence (`farm`, `livestock`, `apiary`/`bees`, `machinery`, `storage`, `manure`, `aquaculture`), matching `lat.md/state-model.md#Active domains` ("activate from state presence, not configuration flags"). `src/farmbench/engine/profit-opportunities.ts#opportunityRelevance` reads the same state presence: e.g. `pond` → 25 when `state.extendedSystems?.aquaculture?.ponds.length > 0` (lines 698–699), `bees` → 35 with an active apiary (lines 664–665), `dairy` → 31 for a dairy herd (lines 674–677), `coop_capital`/`contract_sale` → 25 when coop active (lines 700–705), `risk_*` → 25 for active insurance/program seams (lines 713–717). Because relevance is recomputed every `buildObservation`, a domain becoming active mid-year re-ranks its levers.

**Runtime-probed.** Canonical `--seed 1` opening: `pond` lever rank **40** (not visible). Pivot state with one pond added: `pond` rank **6**, `domains` became `['farm','livestock','machinery','storage','aquaculture']`, and `pond` appeared as the **8th** entry in `Observation.opportunities`. This directly demonstrates newly active domain → visible opportunity in the same seeded state.

**Verdict:** PASS — rotation is live and observable (source-verified + runtime-probed).
