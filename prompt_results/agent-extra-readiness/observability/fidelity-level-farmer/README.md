# Audit index — fidelity-level-farmer

**Lens:** Do full/noisy/delayed/missing views change only what the model sees?
**Verdict:** **PASS — perturbation is view-only and live.** Full identical, noisy value-only, delayed hides current-day records, missing keeps main counts consistent. Two Low structural risks remain.
**Finding count:** 2 open (2 Low)

## Evidence protocol
- **source-verified** — exact `path#symbol` pair plus its live-caller chain, read from current `src/` during this re-run.
- **runtime-probed** — `--seed 1` public-surface run driven through `createRun`/`createSession`/`invokeTool` under `node --experimental-strip-types` with the bun-shim loaders (no bun on PATH, no live model provider). Observations read via `get_observation`; helper-level probes call the published functions directly on the same seeded state. Results quoted below were captured this run.
- **committed-artifact** — published design contract in `lat.md/**` or a released change record in `CHANGELOG.md`; used only to state intent or a landed fix, never as proof of behavior.
- No source, test, config, `lat.md`, prompt or golden/reference artifact was changed by this audit.

## Stage documents (one per Section 3 stage)
1. [stage-01-tool-exposure.md](stage-01-tool-exposure.md)
2. [stage-02-view-application.md](stage-02-view-application.md)
3. [stage-03-full-fidelity.md](stage-03-full-fidelity.md)
4. [stage-04-noisy-fidelity.md](stage-04-noisy-fidelity.md)
5. [stage-05-delayed-fidelity.md](stage-05-delayed-fidelity.md)
6. [stage-06-missing-fidelity.md](stage-06-missing-fidelity.md)
7. [stage-07-action-and-settlement.md](stage-07-action-and-settlement.md)
8. [stage-08-evidence-and-settlement.md](stage-08-evidence-and-settlement.md)

## Top findings
- F1 (Low) — delayed notice filter ignores `yearIndex` (no leak on seed 1).
- F2 (Low) — generic missing projection does not reconcile sibling counts (main observation does).

## Now-fixed since the stale audit
- Stale finding "delayed views leak current-day records" — resolved: postings/events emptied and notices restricted to earlier days; seed 1 probe showed no current-day notice.
- Stale finding "missing views desync counts" — resolved for the main observation: `fieldCount`, `workOrderIds`, `workOrderCount` and `noticeCount` are recomputed after record removal (`observability.ts` 254–263).
- Stale finding "publication helper has no live caller in dispatcher transcript" — resolved: `observationWithSessionContext` calls both `applyObservability` and `applyAgentObservability` (`dispatcher-transcript.ts` 72/88).
- Stale finding "full fidelity changes the view" — resolved: full returns the same object by reference (runtime-probed).

## Deliverable map
`README.md` (this index), eight `stage-0N-*.md` documents, and `findings-and-fixes.md`.
