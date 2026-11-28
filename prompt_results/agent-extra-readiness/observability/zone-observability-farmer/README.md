# Audit index — zone-observability-farmer

**Lens:** Do zone alert cause chains and paged reads work in realism while standard stays unchanged?
**Verdict:** **PASS — additive, standard-safe zone observability is live and correct.** Cause chains survive, pagination is exact, and standard slices are empty.
**Finding count:** 0 open findings

## Evidence protocol
- **source-verified** — exact `path#symbol` pair plus its live-caller chain, read from current `src/` during this re-run.
- **runtime-probed** — `--seed 1` public-surface run driven through `createRun`/`createSession`/`invokeTool` under `node --experimental-strip-types` with the bun-shim loaders (no bun on PATH, no live model provider). Observations read via `get_observation`; helper-level probes call the published functions directly on the same seeded state. Results quoted below were captured this run.
- **committed-artifact** — published design contract in `lat.md/**` or a released change record in `CHANGELOG.md`; used only to state intent or a landed fix, never as proof of behavior.
- No source, test, config, `lat.md`, prompt or golden/reference artifact was changed by this audit.

## Stage documents (one per Section 3 stage)
1. [stage-01-tool-exposure.md](stage-01-tool-exposure.md)
2. [stage-02-alert-source.md](stage-02-alert-source.md)
3. [stage-03-briefing-mapping.md](stage-03-briefing-mapping.md)
4. [stage-04-page-bounds.md](stage-04-page-bounds.md)
5. [stage-05-cursor-walk.md](stage-05-cursor-walk.md)
6. [stage-06-fidelity-split.md](stage-06-fidelity-split.md)
7. [stage-07-action.md](stage-07-action.md)
8. [stage-08-evidence-and-settlement.md](stage-08-evidence-and-settlement.md)

## Top findings
- No open findings; every suspected seam in the prompt is resolved in current source.

## Now-fixed since the stale audit
- Stale finding "page cursors drop cells when limit is capped" — resolved: `paginate` advances by `sliced.length`; 73-row walk returned all cells exactly once.
- Stale finding "additive realism module perturbs standard runs" — resolved: standard probe showed zero zone alerts and no zone observation keys; module is surface-only.
- Stale finding "cause chains lost in briefing mapping" — resolved: `zoneBriefingAlerts` embeds the full chain in the message and maps severity.
- Stale line-number citations regenerated after the zone-observability / realism split.

## Deliverable map
`README.md` (this index), eight `stage-0N-*.md` documents, and `findings-and-fixes.md`.
