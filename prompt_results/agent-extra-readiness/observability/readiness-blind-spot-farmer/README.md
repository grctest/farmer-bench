# Audit index — readiness-blind-spot-farmer

**Lens:** Do crew and herd readiness name the exact due chore, its due day and the enabling tool (with alternatives when blocked)?
**Verdict:** **PARTIAL / FAIL — readiness is live and observable, but advisory-only.** Reason strings reach the agent; due day, enabling tool and blocked-capability alternatives do not.
**Finding count:** 5 open (2 High, 2 Medium, 1 Low)

## Evidence protocol
- **source-verified** — exact `path#symbol` pair plus its live-caller chain, read from current `src/` during this re-run.
- **runtime-probed** — `--seed 1` public-surface run driven through `createRun`/`createSession`/`invokeTool` under `node --experimental-strip-types` with the bun-shim loaders (no bun on PATH, no live model provider). Observations read via `get_observation`; helper-level probes call the published functions directly on the same seeded state. Results quoted below were captured this run.
- **committed-artifact** — published design contract in `lat.md/**` or a released change record in `CHANGELOG.md`; used only to state intent or a landed fix, never as proof of behavior.
- No source, test, config, `lat.md`, prompt or golden/reference artifact was changed by this audit.

## Stage documents (one per Section 3 stage)
1. [stage-01-tool-exposure.md](stage-01-tool-exposure.md)
2. [stage-02-care-status-source.md](stage-02-care-status-source.md)
3. [stage-03-readiness-in-observation.md](stage-03-readiness-in-observation.md)
4. [stage-04-alternative-paths.md](stage-04-alternative-paths.md)
5. [stage-05-crew-readiness.md](stage-05-crew-readiness.md)
6. [stage-06-action.md](stage-06-action.md)
7. [stage-07-feedback.md](stage-07-feedback.md)
8. [stage-08-evidence-and-settlement.md](stage-08-evidence-and-settlement.md)

## Top findings
- F1 (High) — `HerdCareObservation` has no due day (runtime-probed on seed 1).
- F2 (High) — no enabling tool on herd readiness.
- F3 (Medium) — crew duties lack due day/tool.

## Now-fixed since the stale audit
- Stale finding "observe tool not exposed" — resolved: `observeToolEntries` registered in `TOOL_REGISTRY`, `--seed 1` `get_observation` OK.
- Stale finding "careStatus has no live caller" — resolved: five live callers verified (observe-views, animal-care, foundation, livestock-tick, livestock-welfare).
- Stale finding "readiness never refreshes" — resolved: `buildObservation` rebuilds readiness from current state each round with a state-identity cache key.
- Stale finding `get_owner_status` has no alternatives — resolved: owner view publishes `blockedCapabilities`/`alternatives` and dispatcher enforces `OWNER_CAPABILITY_TOOLS` (`lat.md/community-welfare.md#Owner work capacity`).
- Stale line-number citations from the earlier pack were regenerated against the refactored source (observation context now lives in `observe-views.ts`).

## Deliverable map
`README.md` (this index), eight `stage-0N-*.md` documents, and `findings-and-fixes.md`.
