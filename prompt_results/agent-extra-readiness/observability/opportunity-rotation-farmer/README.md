# Audit index — opportunity-rotation-farmer

**Lens:** Do opportunities rotate to newly active domains across a pivot season?
**Verdict:** **PASS — rotation is live, observable and correct.** Relevance ordering plus an 8-entry cap and a reserved sell-side slot; the documented count now matches the source.
**Finding count:** 0 open findings

## Evidence protocol
- **source-verified** — exact `path#symbol` pair plus its live-caller chain, read from current `src/` during this re-run.
- **runtime-probed** — `--seed 1` public-surface run driven through `createRun`/`createSession`/`invokeTool` under `node --experimental-strip-types` with the bun-shim loaders (no bun on PATH, no live model provider). Observations read via `get_observation`; helper-level probes call the published functions directly on the same seeded state. Results quoted below were captured this run.
- **committed-artifact** — published design contract in `lat.md/**` or a released change record in `CHANGELOG.md`; used only to state intent or a landed fix, never as proof of behavior.
- No source, test, config, `lat.md`, prompt or golden/reference artifact was changed by this audit.

## Stage documents (one per Section 3 stage)
1. [stage-01-tool-exposure.md](stage-01-tool-exposure.md)
2. [stage-02-opportunity-source.md](stage-02-opportunity-source.md)
3. [stage-03-active-domain-trigger.md](stage-03-active-domain-trigger.md)
4. [stage-04-slice-selection.md](stage-04-slice-selection.md)
5. [stage-05-count-reconciliation.md](stage-05-count-reconciliation.md)
6. [stage-06-action.md](stage-06-action.md)
7. [stage-07-feedback.md](stage-07-feedback.md)
8. [stage-08-evidence-and-settlement.md](stage-08-evidence-and-settlement.md)

## Top findings
- No open findings; every suspected seam in the prompt is resolved in current source.

## Now-fixed since the stale audit
- Stale finding "visible list is a fixed leading slice that never rotates" — resolved: relevance sort in `visibleProfitOpportunities` plus `selectObservedOpportunities`; `tax` observed entering the slice at day 90.
- Stale finding "doc says four, source uses eight" — resolved: `lat.md/tools.md#Observations` now says eight, matching `MAX_OBSERVED_OPPORTUNITIES = 8`.
- Stale finding "phantom advertised tools" — resolved: `validateRegisteredToolReference` gates every lever tool (profit-opportunities.ts 793) and metered export tool swapping (788–792).
- Stale finding "observation entries lack tool/label/requires" — resolved: buildObservation projects all four fields (observe.ts 2523–2537).

## Deliverable map
`README.md` (this index), eight `stage-0N-*.md` documents, and `findings-and-fixes.md`.
