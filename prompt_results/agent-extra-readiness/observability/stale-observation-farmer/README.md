# Audit index — stale-observation-farmer

**Lens:** Can the agent distinguish fresh from stale readings before acting?
**Verdict:** **PASS — freshness signaling is live, observable and correct.** Pre-expiry warnings, post-expiry staleness and a named refresh tool all verified; one Low end-of-year edge case remains.
**Finding count:** 1 open (1 Low)

## Evidence protocol
- **source-verified** — exact `path#symbol` pair plus its live-caller chain, read from current `src/` during this re-run.
- **runtime-probed** — `--seed 1` public-surface run driven through `createRun`/`createSession`/`invokeTool` under `node --experimental-strip-types` with the bun-shim loaders (no bun on PATH, no live model provider). Observations read via `get_observation`; helper-level probes call the published functions directly on the same seeded state. Results quoted below were captured this run.
- **committed-artifact** — published design contract in `lat.md/**` or a released change record in `CHANGELOG.md`; used only to state intent or a landed fix, never as proof of behavior.
- No source, test, config, `lat.md`, prompt or golden/reference artifact was changed by this audit.

## Stage documents (one per Section 3 stage)
1. [stage-01-tool-exposure.md](stage-01-tool-exposure.md)
2. [stage-02-date-arithmetic.md](stage-02-date-arithmetic.md)
3. [stage-03-reading-validity.md](stage-03-reading-validity.md)
4. [stage-04-stale-alert-timing.md](stage-04-stale-alert-timing.md)
5. [stage-05-enabling-tool.md](stage-05-enabling-tool.md)
6. [stage-06-sensor-noise.md](stage-06-sensor-noise.md)
7. [stage-07-action.md](stage-07-action.md)
8. [stage-08-evidence-and-settlement.md](stage-08-evidence-and-settlement.md)

## Top findings
- F1 (Low) — imagery `validUntilDay` clamps at 365 without rolling the year.

## Now-fixed since the stale audit
- Stale finding "imagery alerts fire only after expiry" — resolved: `IMAGERY_EXPIRY_WARNING_DAYS = 2` pre-expiry warning observed on day 14 for a day-15 expiry (`imagery.ts` 83, 362–378).
- Stale finding "stale alert names no enabling tool" — resolved: `enablingTool: order_imagery` on every imagery alert (375), preserved in observation.
- Stale finding "noise model published without live sensor caller" — resolved: `sensorNoiseMultiplier` called by `orderImagery` (imagery.ts 170–175) and `order_scouting` (info-economy.ts 585–611), with confidence derived from the multiplier.
- Stale finding `infoNotExpired` boundary wrong — resolved: `<=` comparison (info-state.ts 289–292) keeps the record fresh through its expiry day; imagery alerts warn before that boundary.

## Deliverable map
`README.md` (this index), eight `stage-0N-*.md` documents, and `findings-and-fixes.md`.
