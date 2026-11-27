# Audit index — fidelity-level farmer

**Lens:** do full/noisy/delayed/missing views change only what the model sees, with state and settlement identical?
**Verdict:** **PARTIAL — view-only for state, but two view-integrity defects.** Full and noisy behave as documented; delayed retains current-day transcript entries; missing drops field records without republishing `fieldCount` (`--seed 1` probe: `fieldCount = 2` while `fields.length = 1`). State is never mutated by any level (source-verified by function signature/copy semantics).

## Evidence protocol
- **Source-verified** = exact file/symbol + live caller chain.
- **Runtime-probed** = `node --experimental-strip-types` (Bun shim), canonical opening (`seed:'1'`), direct `buildObservation` + `applyObservability` calls; a second field was added to force a dropped record under `missing`, and a synthetic current-day transcript entry was injected to test `delayed`. **No dispatcher/provider probe.**

## Stage documents
1. [stage-01 — Tool exposure](stage-01-tool-exposure.md)
2. [stage-02 — View application](stage-02-view-application.md)
3. [stage-03 — Full fidelity](stage-03-full-fidelity.md)
4. [stage-04 — Noisy fidelity](stage-04-noisy-fidelity.md)
5. [stage-05 — Delayed fidelity](stage-05-delayed-fidelity.md)
6. [stage-06 — Missing fidelity](stage-06-missing-fidelity.md)
7. [stage-07 — Action and settlement](stage-07-action-and-settlement.md)
8. [stage-08 — Evidence and settlement](stage-08-evidence-and-settlement.md)

## Headline findings
See [findings-and-fixes.md](findings-and-fixes.md): 1 High (`missing` desyncs `fieldCount`), 1 Medium (`delayed` leaks current-day transcript), 2 Low (noise ignores some numeric slices; full/noisy view metadata absent or advisory-only).

## Design anchors
`lat.md/providers.md#Fidelity and perturbation`, `lat.md/tools.md#Observations`, `lat.md/runner-internals.md#Observation and result caching`.
