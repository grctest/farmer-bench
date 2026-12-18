# Stage 5 — Count reconciliation

**Stage question:** does the doc's stated number of opportunities match the number the source actually shows?

## Documented contract

`lat.md/tools.md#Observations`: "A bounded `opportunities` list (up to eight, capped by `MAX_OBSERVED_OPPORTUNITIES`) … `get_profit_levers` publishes the full validated lever list … rather than this truncated observation slice."

## The counts that exist

| Surface | Count | Source |
| --- | --- | --- |
| Catalog of levers | **63** | `profit-opportunities.ts#PROFIT_OPPORTUNITIES` (25–416) |
| Available on a state | N (state-dependent) | `#visibleProfitOpportunities` (1036–1061) |
| Observation slice | **≤ 8** (1 critical + ≤7 rest) | `observe.ts#MAX_OBSERVED_OPPORTUNITIES` 131, `#selectObservedOpportunities` 726–746 |
| Prompt after trimming | **≤ 8**, or **0** when the `opportunities` trim step fires | `prompt.ts` 475–478, 840–846 |
| `get_profit_levers.levers` | N (full available list) | `profit-levers.ts` 31–33 |
| `get_profit_levers.opportunityReport` | **63 rows** | `profit-levers.ts` 34, `observe.ts#fullOpportunityReport` 759–779 |
| Dashboard turn view | `opportunityCandidates` = N, `opportunityCatalog` = 63, `opportunities` = ≤8 | `src/_elysia/app/src/sessions/observation.ts` 6019–6044, 6143–6144 |

## What works

- The documented **eight** matches the source cap exactly (`MAX_OBSERVED_OPPORTUNITIES = 8`). This part of the doc is accurate.
- The dashboard reconciles the observed slice against the full candidate and catalog counts for a human reader.
- `get_profit_levers` exposes the full available list and the 63-row report for a native agent.

## What is broken or missing

### ORF-09 (Medium) — the Observation publishes no opportunity count or dropped count

`Observation.opportunities` (`observe.ts` 2682) has no sibling `opportunityCount`, `opportunityCandidates` or `opportunitiesDropped`, unlike notices (`noticeCount`, `noticesDropped`, `actionableNotices`) and work orders (`workOrderCount`). An agent receiving eight entries cannot tell whether eight is the whole set or a truncated view of 63. The dashboard adds those counts only in the human session projection (`_elysia/app/src/sessions/observation.ts` 6143–6144), so the model never sees the denominator. This is exactly the reconciliation the audit prompt asks for, and it exists only on the human side.

**Fix:** add `opportunityCount` (available candidates), `opportunityCatalogCount` and `opportunityDropped` to `Observation` beside `opportunities`, populate them in `buildObservation` from `visibleOpportunities.length` and `PROFIT_OPPORTUNITIES.length`, and render them in the prompt. Assert in `tests/unit/w3-observation.test.ts` that `len(opportunities) + dropped == count`.

### ORF-10 (Medium) — the opportunity section is the first decision section dropped under prompt pressure, and the opt-out has no caller

`src/farmbench/providers/prompt.ts` trims in this order when the prompt exceeds its budget (701–872): notices → alerts → transcript → postings → events → infrastructure → externalities → activity → tool-transcript → **opportunities** → weather → reputation → yesterday. The opportunity step (836–846) replaces the list with `[]` unless `options.preserveDecisionSections === true`; no caller anywhere sets that option (only the declaration at line 123 and the two reads at 836/894 exist). The floor-truncation path likewise preserves opportunities only under that flag (883–900), so `preserved.opportunities.slice(0, 8)` at line 478 is dead in the live path.

**Fix:** keep opportunities in the trimmed set (move the step after weather/reputation or preserve the top few), or set `preserveDecisionSections: true` in the provider session, and add a prompt-budget test that asserts the opportunity ids survive trimming on a canonical busy state.

### ORF-14 (Low) — the cap is a private constant duplicated as a literal

See `04-slice-selection.md#ORF-14`. The doc cites `MAX_OBSERVED_OPPORTUNITIES`, but it is not exported from `observe.ts`, and the prompt re-hard-codes `8`.

**Fix:** export the constant from a shared module and import it in `prompt.ts` and tests.

## Count verdict

The doc's stated **eight matches the observation cap**. The reconciliation fails on the *other* counts: the agent sees no denominator, the prompt may show zero, and the tool/dashboard show 63 and N. The doc should state "up to eight of the currently available levers (63 in the catalog); call `get_profit_levers` for the full list" rather than implying eight is the opportunity set.
