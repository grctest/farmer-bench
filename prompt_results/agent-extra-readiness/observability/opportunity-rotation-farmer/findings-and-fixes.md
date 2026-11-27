# Findings and fixes — opportunity-rotation farmer

Severity order: High > Medium > Low. Evidence is either a file/symbol pair plus live-caller chain or the stated fixed-seed observation probe. No dispatcher probe was run.

## F1 (Medium) — Documented count (four) contradicts source cap (eight)
`lat.md/tools.md#Observations` line 30 says "up to four"; `src/farmbench/engine/observe.ts#MAX_OBSERVED_OPPORTUNITIES` line 58 is 8 and `selectObservedOpportunities` line 623 uses it. `--seed 1` probe: `Observation.opportunities.length === 8` both before and after pivot.
**Fix:** update the doc to "up to eight" (or change the constant to 4 if the design contract is authoritative, then re-verify the persona-critical slot reservation at line 77 still fits).

## F2 (Low) — Leading slice can crowd out a newly active, low-relevance domain
`src/farmbench/engine/observe.ts#selectObservedOpportunities` lines 608–625 keeps a fixed leading window of 8 with one persona-critical slot. `src/farmbench/engine/profit-opportunities.ts#opportunityRelevance` (lines 650–767) scores most domain levers at 25–35 but some at 5–12 (`soil_test`, `precision`, `plan`, `programs`, `sell_direct_channel`). A newly active domain whose lever scores below the window never rotates in, even though it is newly relevant. The pond pivot succeeded only because `pond` scored 25 and reached rank 6.
**Fix:** when building the slice, prioritise levers belonging to domains that just became active (compare `activeDomains(state)` against a previous-domains marker or use a "new domain" relevance boost in `opportunityRelevance`) before applying the leading cut.

## F3 (Low) — Persona-critical reserved lever is tool-validated but not `requires`-validated
`src/farmbench/engine/observe.ts#buildObservation` lines 2424–2438 validates `item.tool` with `validateRegisteredToolReference` but copies `item.requires` verbatim; `profit-opportunities.ts#visibleValidatedProfitOpportunities` (lines 803–806) only re-exports `visibleProfitOpportunities` and adds no extra check despite its name.
**Fix:** make the validated wrapper actually validate `requires` against a published prerequisite registry (or rename it to avoid implying a stronger contract), so a newly surfaced lever cannot advertise an impossible prerequisite.

## What works (source-verified + probe)
- `visibleProfitOpportunities` has three live callers: `visibleValidatedProfitOpportunities` → `observe-views.ts#buildObservationTail` line 3092 → `buildObservation` line 2424; and `providers/prompt.ts#buildDayPrompt` line 285.
- Relevance ordering is state-derived (`profit-opportunities.ts#opportunityRelevance` lines 650–767) and active domains come from state presence (`active-domains.ts#activeDomains` lines 11–35).
- `--seed 1` pivot: `pond` rank 40 → 6, observed slice rotated from `soil_test` to `pond`, `domains` gained `aquaculture`.
- No stale symbols were found in the cited paths.
