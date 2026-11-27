# Audit index — opportunity-rotation farmer

**Lens:** do profit opportunities rotate to newly active domains across a pivot season, and does the documented count match the source?
**Verdict:** **PARTIAL — rotation works, documented count is stale.** `visibleProfitOpportunities` is live and re-sorts by state-derived relevance; activating an aquaculture domain moved the `pond` lever from rank 40 to rank 6 and into the fixed-seed observation. But `lat.md/tools.md#Observations` says "up to four" while `src/farmbench/engine/observe.ts#MAX_OBSERVED_OPPORTUNITIES` is 8, and the observed slice is a leading cut that can still crowd out a low-relevance newly active domain.

## Evidence protocol
- **Source-verified** = exact file/symbol + live caller chain in current source.
- **Runtime-probed** = `node --experimental-strip-types` (Bun shim) loaded the validated catalog, built the canonical opening with `buildStartingState`, and called `buildObservation(state, {seed:'1'})` plus `visibleProfitOpportunities`. A pivot state was made by adding `extendedSystems.aquaculture.ponds = [{id:'P-1'}]`. **No `farmbench run --seed 1` dispatcher round was executed** (bun is not on PATH here); no provider was invoked.

## Stage documents
1. [stage-01 — Tool exposure](stage-01-tool-exposure.md)
2. [stage-02 — Opportunity source](stage-02-opportunity-source.md)
3. [stage-03 — Active-domain trigger](stage-03-active-domain-trigger.md)
4. [stage-04 — Slice selection](stage-04-slice-selection.md)
5. [stage-05 — Count reconciliation](stage-05-count-reconciliation.md)
6. [stage-06 — Action](stage-06-action.md)
7. [stage-07 — Feedback](stage-07-feedback.md)
8. [stage-08 — Evidence and settlement](stage-08-evidence-and-settlement.md)

## Headline findings
See [findings-and-fixes.md](findings-and-fixes.md): 1 Medium (doc/source count mismatch), 2 Low (leading-slice crowd-out risk; no `requires` validation for the reserved lever), plus source-verified pass on rotation.

## Scope
No home-life/succession material; only the opportunity feed and active-domain contract (`lat.md/state-model.md#Active domains`).
