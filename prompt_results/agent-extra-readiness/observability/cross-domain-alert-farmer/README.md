# Audit index — cross-domain-alert-farmer

**Lens:** Does the alert fan-in preserve severity order, uniqueness and late-activating seams?
**Verdict:** **PARTIAL / FAIL — one real ordering defect.** Fan-in is complete and uncapped and ids are unique in practice, but three tail feeds are appended after the severity sort, so high/medium alerts can sit below low alerts.
**Finding count:** 3 open (1 Medium, 2 Low)

## Evidence protocol
- **source-verified** — exact `path#symbol` pair plus its live-caller chain, read from current `src/` during this re-run.
- **runtime-probed** — `--seed 1` public-surface run driven through `createRun`/`createSession`/`invokeTool` under `node --experimental-strip-types` with the bun-shim loaders (no bun on PATH, no live model provider). Observations read via `get_observation`; helper-level probes call the published functions directly on the same seeded state. Results quoted below were captured this run.
- **committed-artifact** — published design contract in `lat.md/**` or a released change record in `CHANGELOG.md`; used only to state intent or a landed fix, never as proof of behavior.
- No source, test, config, `lat.md`, prompt or golden/reference artifact was changed by this audit.

## Stage documents (one per Section 3 stage)
1. [stage-01-tool-exposure.md](stage-01-tool-exposure.md)
2. [stage-02-alert-sources.md](stage-02-alert-sources.md)
3. [stage-03-fan-in.md](stage-03-fan-in.md)
4. [stage-04-severity-order.md](stage-04-severity-order.md)
5. [stage-05-uniqueness.md](stage-05-uniqueness.md)
6. [stage-06-late-activating-seams.md](stage-06-late-activating-seams.md)
7. [stage-07-action.md](stage-07-action.md)
8. [stage-08-evidence-and-settlement.md](stage-08-evidence-and-settlement.md)

## Top findings
- F1 (Medium) — tail feeds bypass `alertPriority` sort (runtime-probed medium-after-low).
- F2 (Low) — no structural dedup guard (no collision observed).
- F3 (Low) — late-domain alerts reachable but mis-ordered.

## Now-fixed since the stale audit
- Stale finding "alerts are sorted by arrival order and truncated" — resolved for the main fan-in: `allAlerts` is severity-sorted by `alertPriority` and never capped (`observe-views.ts` 2977–2980).
- Stale finding "alerts carry no enabling tool" — resolved: post-fan-in inference fills `enablingTool` (`observe-views.ts` 2965–2976) and `domainAlert` validates it.
- Stale finding "duplicate ids crowd out distinct alerts" — no evidence found; seed 1 has zero duplicates and no cap drops alerts (downgraded to structural Low, F2).
- Stale line-number citations regenerated after the observe/observe-views/observe-alerts split.

## Deliverable map
`README.md` (this index), eight `stage-0N-*.md` documents, and `findings-and-fixes.md`.
