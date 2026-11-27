# Audit index — cross-domain-alert farmer

**Lens:** does the alert fan-in preserve severity order, uniqueness, and late-activating seams?
**Verdict:** **PARTIAL — severity order and late-domain inclusion work; uniqueness has no implementation.** The merged list is sorted by published severity priority (`alertPriority`) and critical realism alerts reach the top, but the fan-in contains **no dedup step**; day 1 happened to have 16 unique ids, which is not proof of a uniqueness guarantee. Zone/pen alerts arrive without an `enablingTool`.

## Evidence protocol
- **Source-verified** = exact file/symbol + live caller chain.
- **Runtime-probed** = `node --experimental-strip-types` (Bun shim), validated catalog + canonical opening, direct `buildObservation(state, {seed:'1'})`; a realism-style state was made by adding a critical zone, a critical pen cohort and a withdrawal record. **No dispatcher probe and no provider call.**

## Stage documents
1. [stage-01 — Tool exposure](stage-01-tool-exposure.md)
2. [stage-02 — Alert sources](stage-02-alert-sources.md)
3. [stage-03 — Fan-in](stage-03-fan-in.md)
4. [stage-04 — Severity order](stage-04-severity-order.md)
5. [stage-05 — Uniqueness](stage-05-uniqueness.md)
6. [stage-06 — Late-activating seams](stage-06-late-activating-seams.md)
7. [stage-07 — Action](stage-07-action.md)
8. [stage-08 — Evidence and settlement](stage-08-evidence-and-settlement.md)

## Headline findings
See [findings-and-fixes.md](findings-and-fixes.md): 1 High (zone/pen alerts advisory-only — no enabling tool), 1 Medium (no dedup in fan-in), 1 Medium (duplicate deadline id adjacent to alert slice), 1 Low (alerts capped by nothing, but no observable cap claim to fail).

## Scope
`lat.md/tools.md#Observations` and `lat.md/engine-support.md#Zones and spatial readers` are the design anchors; no succession/home-life auditing.
