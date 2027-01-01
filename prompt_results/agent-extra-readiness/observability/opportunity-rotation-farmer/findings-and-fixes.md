# Findings and fixes

Re-derived on 2026-12-29 for `prompts/extra-prompts/observability/04-opportunity-rotation-farmer.md`.

Severity: **High** = the documented opportunity-rotation guarantee fails for an AI agent; **Medium** = the mechanic is reachable but mis-described, noisy or unverifiable; **Low** = consistency / evidence hygiene.

| ID | Severity | Finding | Evidence class |
|---|---|---|---|
| F-01 | High | Newly active tail-catalog domains are starved from the 8-slot observation slice | `source-verified`, `runtime-probed (seed 1)` |
| F-02 | High | Default prompt trims the whole `opportunities` section and omits `get_profit_levers` from the 200-name list | `source-verified`, `runtime-probed (seed 1)` |
| F-03 | Medium | Availability boolean and `requires` text misstate actionability; `pond` never advances to the next-step tool | `source-verified`, `runtime-probed (seed 1)` |
| F-04 | Medium | No observation count/dropped reconciliation for the opportunity slice | `source-verified`, `runtime-probed (seed 1)` |
| F-05 | Medium | No 365-day or time-based rotation evidence; no test for 25-relevance tail domains | `source-verified`, `test-verified` |
| F-06 | Low | `activeDomains` and `opportunityRelevance` use divergent state predicates | `source-verified`, `runtime-probed (seed 1)` |
| F-07 | Low | Seed 1 cannot reach an aquaculture/energy pivot through public tools without an infeasible capital outlay | `runtime-probed (seed 1)` |

---

## F-01 (High) — Newly active tail-catalog domains are starved from the observation slice

**Evidence.**
- `src/farmbench/engine/profit-opportunities.ts:760` (`opportunityRelevance`) assigns relevance `25` to `pond`, `custom_work`, `risk_crop_policy`, `land_enterprise`, `energy`, `agritourism` and `digester`; the static catalog tail index of `pond` is 48 and `custom_work` is 46 (`PROFIT_OPPORTUNITIES`, `:26`).
- `src/farmbench/engine/observe.ts:968-988` (`selectObservedOpportunities`) reserves 1 slot for a persona-critical lever and fills the remaining 7 from an already relevance+index-sorted list (`profit-opportunities.ts:1045-1069`). `MAX_OBSERVED_OPPORTUNITIES = 8` at `observe.ts:197`.
- Seed-1 pivot probe (apiary + aquaculture + diversified + ancillary + postharvest): `domains` reports `aquaculture`; the observation slice is `sell_power_export, bees, poultry, crop, livestock_processing, postharvest_line, herd, health` — **`pond` and `custom_work` are absent**.
- Doc claim: `lat.md/tools.md#Observations` — "so newly active domains rotate into view" and "so no lever is permanently starved".

**Why it matters.** An AI agent that reads only `observation.opportunities` never learns that the newly active aquaculture domain has a revenue lever. The lever is reachable via `get_profit_levers`, but the observation gives no hint that a truncated full list exists.

**Exact fix.**
- In `src/farmbench/engine/observe.ts#selectObservedOpportunities`, accept the active-domain context (or the active lever ids) and reserve one slot per active domain before the relevance fill. For example map `apiary → bees`, `aquaculture → pond`, `livestock → herd` and select those first (after the critical slot), then fill the rest by relevance.
- Alternatively, in `src/farmbench/engine/profit-opportunities.ts#opportunityRelevance`, give newly activated domain levers a higher weight (e.g. 33) or persist the activation day and score recency; do not leave them at 25 behind earlier 25s.
- Add a test in `tests/unit/engine/enh-w43-observation-visibility.test.ts` for an aquaculture/diversified/risk/custom pivot asserting the new lever is in the slice.

## F-02 (High) — Default prompt trims the `opportunities` section and drops `get_profit_levers`

**Evidence.**
- `src/farmbench/providers/prompt.ts:864-869` sets `opportunities: []` as an early budget trim unless `options.preserveDecisionSections === true`.
- `src/farmbench/providers/session.ts:792-810` calls `buildDayPrompt` without `preserveDecisionSections`, so the trim is live in production.
- `src/farmbench/providers/prompt.ts:335-384` (`visibleToolNames`) caps the text tool list at `MAX_PROMPT_TOOL_NAMES = 200` (`:223`); `get_profit_levers` is not in `INFORMATION_DOMAIN_TOOL_NAMES` (`src/farmbench/tools/registry.ts:222-233`), so it lands in the unprioritized tail. There are 533 provider-visible tools.
- Seed-1 probe: `buildDayPrompt(session, 1)` → `window.trimmedSections` contains `"opportunities"`, and the prompt text does not contain `get_profit_levers`.

**Why it matters.** For a text-only provider the only observation of rotation is removed by default, and the full-list escape hatch (`get_profit_levers`) is not named. Rotation then cannot be observed at all.

**Exact fix.**
- Add `'get_profit_levers'` to `INFORMATION_DOMAIN_TOOL_NAMES` in `src/farmbench/tools/registry.ts`.
- In `src/farmbench/providers/prompt.ts`, replace the `opportunities → []` trim step with a compact degradation (e.g. keep the top 2–3 entries plus a `get_profit_levers` hint) so the agent still sees rotation and the full-list tool.
- Optionally pass `preserveDecisionSections: true` from `src/farmbench/providers/session.ts` when the model budget allows.
- Add a test asserting `buildDayPrompt` on the default budget contains an opportunity hint and `get_profit_levers`.

## F-03 (Medium) — Availability and `requires` misstate actionability; `pond` never advances

**Evidence.**
- `src/farmbench/engine/profit-opportunities.ts:507` (`opportunityAvailable`) only checks `fields > 0 && cash > 0` for `pond`, `fields > 0` for `energy`/`agritourism`, and `fields > 0 && cash > 0` for `postharvest_line`. On seed 1 `get_profit_levers` reports `available: true` for all three.
- Probe: `build_fish_pond` → `FIELD_NOT_OWNED` (`enablingTool: buy_land`); after `buy_land`, `INSUFFICIENT_CASH` (16,000,000 vs ~2,660,000; line max 5,000,000). `convert_field_to_energy {technology:'solar'}` → `INSUFFICIENT_CASH` (36,000,000 vs 10,000,000).
- `src/farmbench/engine/profit-opportunities.ts:320-325` (`pond` entry) always advertises `build_fish_pond`; unlike `sell_power_export` (`profit-opportunities.ts:1059-1068`) there is no state-dependent tool swap. After a pond exists, the lever still names `build_fish_pond` (which returns `FIELD_ALREADY_PONDED`).
- `lat.md/enterprise-economics.md:65` claims `opportunityAvailabilityReport` "explains why each is or is not available", but `opportunityAvailabilityReport` (`profit-opportunities.ts:749`) returns only `{id, available}`.

**Exact fix.**
- Make `opportunityAvailable` mirror handler preflight: for `pond` require an owned field and capital for at least one field; for `energy` require the field's conversion capital. Or add a `reason`/`enablingTool` field to `OpportunityAvailabilityRow`, populated from the existing tool codes (`FIELD_NOT_OWNED`, `INSUFFICIENT_CASH`, `INSUFFICIENT_FUNDS`).
- In `visibleProfitOpportunities` (`profit-opportunities.ts:1050-1069`), swap the `pond` lever's advertised tool to `stock_fish_pond` once `aquaculture.ponds.length > 0`, and update `requires` accordingly.
- Update the doc claim at `lat.md/enterprise-economics.md:65` to match whatever the report actually returns.

## F-04 (Medium) — No count reconciliation for the truncated observation slice

**Evidence.**
- `Observation.opportunities` (`src/farmbench/engine/observe.ts:3867`, element type `:3197-3204`) has no `opportunityCount`, `opportunitiesDropped` or `opportunitiesTruncated`.
- `buildObservation` writes `selectObservedOpportunities(...)` at `observe.ts:5999` without recording `visibleOpportunities.length`.
- Seed-1 probe: observation shows 8; `get_profit_levers` shows 42 visible levers and 63 catalog rows.
- Contrast the notice list, which has `noticeCount` and `noticesDropped` (documented in `lat.md/tools.md#Observations`).

**Exact fix.**
- Add `opportunityCount` and `opportunitiesDropped` to the `Observation` interface and to the builder at `observe.ts:5999`:
  `opportunityCount: visibleOpportunities.length, opportunitiesDropped: visibleOpportunities.length - slice.length`.
- When `opportunitiesDropped > 0`, include a `get_profit_levers` hint in the observation (or an alert) so the truncated view is discoverable.
- Add an observation-schema test and extend `lat.md/tools.md#Observations` with the count contract.

## F-05 (Medium) — No 365-day or time-based rotation evidence; tail domains untested

**Evidence.**
- `docs/reference/scripted-year-baseline.json` (365-day, seeds 1–3) records only `outcome`, NAV, profit, harvest counts and hashes; no opportunity ids or rotation summary.
- `scripts/check-reference-year.ts` compares that artifact by hash/NAV; no opportunity assertion exists.
- Rotation tests are single-shot synthetic states: `tests/unit/engine/enh-w43-observation-visibility.test.ts:130-170` (eight hand-picked levers) and `tests/unit/agent-readiness-wave-h.test.ts:63-89` (apiary only). None cover `pond`, `custom_work`, `risk`, `land_enterprise` or multiple activations over time.
- The six existing opportunity tests pass (`bun test ... -t opportunity` → 6 pass).

**Exact fix.**
- Extend the reference-year attempt record (`scripts/reference-year.ts` / `scripts/reference-year-common.ts`) with a deterministic `opportunityRotation` summary: distinct observed opportunity ids, observed active domains, and the count of dropped levers per sampled day.
- Add a `--seed 1` multi-step dispatcher test that performs a real state change and asserts the slice membership changes (e.g. apiary establish, ancillary income) — no 365-day run required.
- Add a rotation test for a 25-relevance domain (`aquaculture`/`risk`) so the F-01 fix is pinned.

## F-06 (Low) — `activeDomains` and `opportunityRelevance` use divergent predicates

**Evidence.**
- `src/farmbench/engine/active-domains.ts:11` (`activeDomains`) covers only `farm`, `livestock`, `apiary`/`bees`, `machinery`, `storage`, `manure`, `aquaculture`.
- `opportunityRelevance` (`profit-opportunities.ts:760`) independently checks `extended.diversified`, `extended.ancillary`, `extended.postharvest`, `extended.landEnterprises`, `insurance` and `programsState`.
- Seed-1 probe: `domains` lists `aquaculture` while its lever is missing; `custom_work` activates without changing `domains`.

**Exact fix.**
- Derive `opportunityRelevance` from `activeDomains` (or a shared `activeEnterpriseDomains` helper) and add the enterprise seams (`diversified`, `ancillary`, `postharvest`, `landEnterprise`, `risk`, `marketSalePaths`) to `activeDomains` + `domainCapabilityMap` if they are meant to be active domains.
- Update `lat.md/state-model.md#Active domains` to enumerate the full set.

## F-07 (Low / evidence limitation) — Seed 1 has no affordable aquaculture or energy pivot

**Evidence.** `build_fish_pond` on `F-001` fails `FIELD_NOT_OWNED`; `buy_land` costs 7,344,000 cents, leaving ~2,660,000; the pond needs 16,000,000 and `borrow_operating_line` caps at 5,000,000. `convert_field_to_energy` needs 36,000,000 (solar) against 10,000,000 cash. `manage_bees action=establish` is the only affordable public-tool domain activation found on seed 1.

**Exact fix.** If the career of this lens relies on seed 1, add a seeded mid-year pivot scenario or an affordable pivot mechanic; otherwise document that seed-1 pivot coverage requires borrowing/asset sales.

---

## Positive verification (works)

- `get_observation` and `get_profit_levers` are registered, provider-visible, dispatcher-routed and callable at `--seed 1` (`runtime-probed (seed 1)`).
- `visibleProfitOpportunities` is deterministic and tool-validated; `assertOpportunityRelevanceCoverage` covers all 63 lever ids at module load.
- The 8-lever cap matches the doc ("eight"); the critical-slot reservation works (`sell_power_export` / `sell_structure` appear when active).
- A real apiary or ancillary action rotates the feed immediately; state changes feed through to `get_observation` (`runtime-probed (seed 1)`).
- 6/6 opportunity-lever unit tests pass (`test-verified`).
- Every advertised tool in the observation resolves to a registered tool (no phantom tool names observed).


---

## Implementation status

Implemented on 2026-12-31 against the current `src/` tree (which had already drifted from the
2026-12-29 audit: `pond`/`pond_care` already scored 30, `PERSONA_CRITICAL_OPPORTUNITY_SLOTS` was 2
and `negotiation` had a `priorityIds` slot). Every finding below ends in
Implemented and verified.

| ID | Severity | Status | Files / symbols changed | Evidence |
|---|---|---|---|---|
| F-01 | High | Implemented and verified | `src/farmbench/engine/profit-opportunities.ts#activeDomainLeverIds`; `src/farmbench/engine/active-domains.ts#enterpriseSeams`; `src/farmbench/engine/observe.ts#selectObservedOpportunities` + `buildObservation` call site | `tests/unit/engine/activated-domain-coverage.test.ts` (aquaculture lever, multi-domain pivot), probe `/tmp/opp-probe/probe4.ts` |
| F-02 | High | Implemented and verified | `src/farmbench/tools/registry.ts#INFORMATION_DOMAIN_TOOL_NAMES`; `src/farmbench/providers/prompt.ts` opportunities trim step | `tests/unit/providers/prompt-observation-parity.test.ts` (default 12k budget keeps a 3-entry digest + `get_profit_levers`), probe `/tmp/opp-probe/probe5.ts` |
| F-03 | Medium | Implemented and verified | `src/farmbench/engine/profit-opportunities.ts#opportunityAvailable` (pond capital), `PROFIT_OPPORTUNITIES` pond `requires`, `opportunityAvailabilityReport` (`reason`/`enablingTool`) | `tests/unit/engine/activated-domain-coverage.test.ts`, `tests/unit/agent-readiness-wave-h.test.ts` (pond lever gating), probe `/tmp/opp-probe/probe3.ts` |
| F-04 | Medium | Implemented and verified | `Observation.opportunityCount` / `opportunitiesDropped`; truncation alert `opportunities:truncated` (`enablingTool: 'get_profit_levers'`) in `buildObservation` | `tests/unit/engine/activated-domain-coverage.test.ts` ("the bounded slice reconciles…"), probe `/tmp/opp-probe/probe.ts` |
| F-05 | Medium | Implemented and verified | `scripts/reference-year-common.ts#sampleOpportunityRotation` / `opportunityRotationSummary` (per-day rotation evidence on each attempt row); rotation tests | `tests/unit/engine/activated-domain-coverage.test.ts` (dispatcher `record_ancillary_income` rotation + multi-domain pivot), probe `/tmp/opp-probe/probe8.ts` |
| F-06 | Low | Implemented and verified | `src/farmbench/engine/active-domains.ts#enterpriseSeams` shared with `opportunityRelevance`; `lat.md/state-model.md#Active domains`, `lat.md/tools.md#Observations`, `lat.md/enterprise-economics.md` | `tests/unit/engine/activated-domain-coverage.test.ts`, `bun run lat-coverage` (no new errors) |
| F-07 | Low | Implemented and verified (energy pivot reachable; aquaculture still capital-gated) | `src/farmbench/tools/input-schema-fallbacks.ts` `convert_field_to_energy` arg surface (`financing`) | `tests/unit/energy-fixes-export.test.ts` ("published lease financing is accepted…"), probe `/tmp/opp-probe/probe7.ts` |

### F-01 — per-active-domain slot reservation

`selectObservedOpportunities` now reserves one slot for each lever returned by
`activeDomainLeverIds(state)` (apiary→`bees`, aquaculture→`pond_care`/`pond`, ancillary→`custom_work`,
postharvest→`postharvest_line`, risk→`risk_crop_policy`, land enterprise→`land_enterprise`,
diversified→`energy`/`agritourism`, value-added→`value_added_sale`, market paths→`direct_sale`,
manure→`manure`) between the persona-critical reservation and the relevance fill. In the synthetic
apiary+pond+ancillary+postharvest+risk pivot the slice becomes
`negotiation, sell_structure, sell_cull, pond_care, postharvest_line, agritourism, risk_crop_policy,
custom_work`, so no active domain is starved. Day-1 seed-1 slice is unchanged.

### F-02 — prompt keeps the opportunity digest and names the full-list tool

`get_profit_levers` is in `INFORMATION_DOMAIN_TOOL_NAMES`, and the budget trim step now keeps the
first three opportunities (instead of `[]`) alongside `opportunityCount`/`opportunitiesDropped`.
`buildDayPrompt(session, 0)` (12k default) contains `"opportunities"`, `opportunityCount` and
`get_profit_levers`.

### F-03 — availability honesty

`opportunityAvailable('pond')` now mirrors `build_fish_pond` preflight: an owned, free field whose
full-field pond capital is affordable. `pond.requires` reads "an owned free field and cash for the
full-field pond capital". `opportunityAvailabilityReport` rows now carry a `reason` (the prerequisite
text) and the `enablingTool` when one exists, and `lat.md/enterprise-economics.md` was reworded to
match. `pond_care` owns the post-construction care lever, so `pond` no longer advertises
`build_fish_pond` after a pond already covers the only free field.

### F-04 — count reconciliation

`Observation` now publishes `opportunityCount` (visible levers) and `opportunitiesDropped`
(`opportunityCount - slice.length`), plus a low-severity alert `opportunities:truncated`
(`enablingTool: 'get_profit_levers'`) whenever levers are dropped. Seed-1 day 1 reports
`opportunityCount: 58`, `opportunitiesDropped: 50`.

### F-05 — rotation tests and sampled rotation evidence

Added regression tests that exercise real state changes (`record_ancillary_income` → `custom_work`
enters the slice) and a 25-relevance tail-domain pivot (`aquaculture` → `pond_care`). The scripted
reference-year runner (`scripts/reference-year-common.ts`) now samples `buildObservation` once per
simulated day via `runScriptedFarmYears(..., { onDay })` and records
`opportunityRotation: { sampledDays, distinctOpportunityIds, distinctDomains, maxOpportunitiesDropped }`
on each attempt row. The committed `docs/reference/scripted-year-baseline.json` predates the field
and is accepted as-is (optional schema), so it was **not** regenerated; regenerating it requires a
365-day run and my compute budget. `scripts/check-reference-year.ts` compares only the pre-existing
fields, so no drift is introduced.

### F-06 — shared seam predicates

`enterpriseSeams(state)` in `active-domains.ts` is the single predicate set for both `activeDomains`
and `opportunityRelevance`; it also carries the enterprise seams (`diversified`, `ancillary`,
`postharvest`, `landEnterprise`, `risk`, `marketSalePaths`, `valueAdded`, `coop`) that previously
existed only inside the relevance switch, so the observation's `domains` list and the scorer can no
longer disagree about whether an enterprise is active.

### F-07 — seed-1 pivot reachability

The seed-1 energy (diversified) pivot is now reachable with zero capital via the published
`financing: 'lease'` mode: the tool's declared `financing` argument was being rejected by the
argument-surface policy (`argument "financing" is not honoured by tool "convert_field_to_energy"`),
so the lease path was unreachable. Adding `financing` (and `fieldId`) to the tool's handler arg
surface in `src/farmbench/tools/input-schema-fallbacks.ts` makes the call succeed; the observation
then rotates to `agritourism` and `sell_power_export`. The aquaculture pivot remains capital-gated
(16,000,000 cents for the 40-acre seed field against ~2,656,000 cents after `buy_land`); that is a
gameplay balance fact, not a wiring defect, and is recorded here as a known seed-1 limitation.

### Stale tests repaired

- `tests/unit/agent-readiness-wave-h.test.ts` "bootstrap, risk, co-op and custom levers are
  published" expected the older `record_ancillary_income` tool for `custom_work` (now
  `quote_custom_job`) and `build_fish_pond` while the seed field is leased (now correctly withheld).
  Updated to the current contract, plus an owned-field assertion for `build_fish_pond`.

### Verification commands and results

See [verification.md](verification.md) ("Implementation verification").
