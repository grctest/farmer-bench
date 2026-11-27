# Audit index — zone-observability farmer

**Lens:** do zone cause-chain alerts and paged reads work in realism while standard stays unchanged?
**Verdict:** **MOSTLY WORKS.** Cause chains and severity survive into the observation; pagination is correctly bounded and a 60-row cursor walk returned every row exactly once in stable order; standard produced zero zone alerts. The remaining gap is actionability — zone/pen alerts carry no enabling tool.

## Evidence protocol
- **Source-verified** = exact file/symbol + live caller chain.
- **Runtime-probed** = `node --experimental-strip-types` (Bun shim), canonical opening (`seed:'1'`) plus a realism-style state (critical zone, critical cohort, treated individual); direct calls to `buildZoneAlerts`, `zoneBriefingAlerts`, `paginate`, `pagingError`, `criticalWakeAlerts`, `quietDayHint` and `buildObservation`. **No dispatcher probe or provider call.**

## Stage documents
1. [stage-01 — Tool exposure](stage-01-tool-exposure.md)
2. [stage-02 — Alert source](stage-02-alert-source.md)
3. [stage-03 — Briefing mapping](stage-03-briefing-mapping.md)
4. [stage-04 — Page bounds](stage-04-page-bounds.md)
5. [stage-05 — Cursor walk](stage-05-cursor-walk.md)
6. [stage-06 — Fidelity split](stage-06-fidelity-split.md)
7. [stage-07 — Action](stage-07-action.md)
8. [stage-08 — Evidence and settlement](stage-08-evidence-and-settlement.md)

## Headline findings
See [findings-and-fixes.md](findings-and-fixes.md): 1 High (zone alerts advisory-only), 2 Low (byte-identical standard claim not runtime-proven; page error codes not surfaced through every paged tool), plus verified pass on cause chains and cursor math.

## Design anchors
`lat.md/engine-support.md#Zones and spatial readers`, `lat.md/spatial-realism.md#Field zones`, `lat.md/tools.md#Observations`.
