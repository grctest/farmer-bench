# Stage 4 — Opportunity coverage

**Question (prompt §3.4, §4):** trace `visibleProfitOpportunities`; do
opportunities for the new domain appear and refresh in observations, or is the
slice frozen from session creation?

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; runtime-probed: none.

## What works

- `src/farmbench/engine/profit-opportunities.ts#visibleProfitOpportunities`
  (:1036–1061) is a **pure function of current state**, not frozen at session
  creation. It maps `PROFIT_OPPORTUNITIES` through `opportunityRelevance`,
  filters with `opportunityAvailable`, sorts by relevance desc with catalog
  index as tie-break, and resolves every advertised tool through
  `validateRegisteredToolReference`. Live caller chains:
  - `src/farmbench/engine/observe-views.ts:5337` → `buildObservation`
    (`observe.ts#buildObservation` :4338 → `get_observation` tool → provider
    prompt);
  - `src/farmbench/providers/prompt.ts:360` — adds each lever's tool to the
    provider's tool-name priority set (`visibleToolNames`, :644);
  - `src/farmbench/tools/registry/profit-levers.ts#get_profit_levers` :31 —
    full list with `focus`;
  - `src/_elysia/app/src/sessions/observation.ts:3210`, :6019 — dashboard
    per-domain readiness.
- Completeness guards run at module load:
  `assertOpportunityAvailabilityCoverage` (:485–504) and
  `assertOpportunityRelevanceCoverage` (:1014–1033) throw on a missing or stale
  case for every published id. Live caller: both are self-invoked at module
  load (:504, :1033), so a new lever without an availability **and** relevance
  case fails at import. This satisfies the prompt's "every helper the docs name
  has a live caller" check for these two guards.
- `visibleValidatedProfitOpportunities` (:1068–1072) is the validated alias;
  all four live callers above use it or `visibleProfitOpportunities`.

## What is broken or missing

- **Manure has no opportunity at all** (finding **F1**). `PROFIT_OPPORTUNITIES`
  (:25–416), `AVAILABILITY_CASE_IDS` (:418–482), `RELEVANCE_CASE_IDS`
  (:947–1011) and the switches in `opportunityAvailable` (:506–733) and
  `opportunityRelevance` (:776–944) contain no manure id. The closest levers —
  `storage` (store_root_crop), `plan`, `digester` — do not operate on the filed
  MMP or its stored manure. An agent that activates manure sees the domain in
  `Observation.domains` but no lever for it in `get_profit_levers`.
- **Activation flags duplicate `activeDomains` and diverge** (finding **F6**).
  `opportunityRelevance` recomputes its own flags from state
  (`apiaryActive`, `herdActive`, `diversifiedActive`, `pondCount`, :756–775)
  instead of consuming `activeDomains`/`domainCapabilityMap`. Consequences:
  - `storage` relevance is `state.inventory.length > 0 ? 23 : 0` (:815–816) —
    keyed to inventory, not to the structures that activate the storage domain
    (active-domains.ts:22–24);
  - `bootstrap_machine` is 8 when `cashCents > 0` (:868–870), and no lever is
    keyed to an existing machine fleet, so activating machinery adds no lever;
  - `pond` rises to 25 only when ponds already exist (:875–876), so it does not
    boost a *newly* active aquaculture domain and loses the tie-break to
    generic 25-valued levers (`herd`, `health`, `bootstrap_herd` at :863–866).
  This is the concrete reason `lat.md/tools.md#Observations`' claim that "newly
  active domains rotate into view" holds only for very high static weights
  (bees 35, dairy/poultry 31, value-added/greenhouse/cover 30).
- **Observation cap and prompt stripping** (finding **F5**): only eight
  opportunities are projected (`observe.ts:131`, 726–746) with one reserved
  sell-side slot (`PERSONA_CRITICAL_OPPORTUNITY_IDS`, :134–147; slots 1, :150).
  `src/farmbench/providers/prompt.ts:836–845` has a trim step that clears
  `opportunities` when the prompt exceeds budget, and the re-preservation at
  :894–899 runs only when `preserveDecisionSections === true` — an option with
  **no caller anywhere in `src/`** (defined at prompt.ts:123 only). So in the
  default provider path a long observation can lose the opportunity slice
  entirely, even though the lever tools are still listed in "Available tools"
  via `visibleProfitOpportunities`.
- Relevance is a hidden numeric ordering; the observed row does not publish its
  relevance or why it rotated in, so an agent cannot tell coverage from noise.

## Fix pointers

- Add a `manure` lever (e.g. `apply_manure` / pollution-rider activation) with
  availability and relevance cases; the two module-load guards will enforce
  completeness (F1).
- Make `opportunityRelevance`/`opportunityAvailable` consume `activeDomains`
  as the single activation authority, and add a "newly active" boost so the
  domain that just activated outranks generic 25s (F6).
- Reserve one observation slot per active domain, publish `relevance` on each
  row, and either wire `preserveDecisionSections: true` at provider call sites
  or re-preserve opportunities by default (F5).
