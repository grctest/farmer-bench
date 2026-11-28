# Audit index — deadline-horizon-farmer

**Lens:** Do payables, named contract dates and the RMA cutoff enter deadlines in time to act?
**Verdict:** **PASS — deadline horizons are live, observable and correct.** A 3-day payable window and a 60-day named-deadline horizon are merged and urgency-sorted, with validated enabling tools.
**Finding count:** 0 open findings

## Evidence protocol
- **source-verified** — exact `path#symbol` pair plus its live-caller chain, read from current `src/` during this re-run.
- **runtime-probed** — `--seed 1` public-surface run driven through `createRun`/`createSession`/`invokeTool` under `node --experimental-strip-types` with the bun-shim loaders (no bun on PATH, no live model provider). Observations read via `get_observation`; helper-level probes call the published functions directly on the same seeded state. Results quoted below were captured this run.
- **committed-artifact** — published design contract in `lat.md/**` or a released change record in `CHANGELOG.md`; used only to state intent or a landed fix, never as proof of behavior.
- No source, test, config, `lat.md`, prompt or golden/reference artifact was changed by this audit.

## Stage documents (one per Section 3 stage)
1. [stage-01-tool-exposure.md](stage-01-tool-exposure.md)
2. [stage-02-obligation-source.md](stage-02-obligation-source.md)
3. [stage-03-payable-window.md](stage-03-payable-window.md)
4. [stage-04-named-deadlines.md](stage-04-named-deadlines.md)
5. [stage-05-deadline-slice.md](stage-05-deadline-slice.md)
6. [stage-06-action.md](stage-06-action.md)
7. [stage-07-feedback.md](stage-07-feedback.md)
8. [stage-08-evidence-and-settlement.md](stage-08-evidence-and-settlement.md)

## Top findings
- No open findings; every suspected seam in the prompt is resolved in current source.

## Now-fixed since the stale audit
- Stale finding "3-day payable window omits lease notice / RMA cutoff" — resolved: `namedDeadlines` uses `NAMED_DEADLINE_HORIZON_DAYS = 60` and RMA cutoff is injected explicitly with `report_crop_loss` (`observe-views.ts` 2997–3014).
- Stale finding "deadline entries have no enabling tool" — resolved: every named deadline validates and publishes `enablingTool` (`observe-alerts.ts` 426–437).
- Stale finding `upcomingObligationItems` default horizon wrong — resolved: callers pass explicit 60/14/30 horizons; function clamps to `[1,365]`.
- Stale line-number citations regenerated after the observe/observe-views/observe-alerts split.

## Deliverable map
`README.md` (this index), eight `stage-0N-*.md` documents, and `findings-and-fixes.md`.
