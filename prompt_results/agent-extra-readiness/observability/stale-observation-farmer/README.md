# Audit index — stale-observation farmer

**Lens:** can the agent distinguish fresh from stale imagery readings before acting, and is the enabling tool named?
**Verdict:** **MOSTLY WORKS — the suspected "alerts only after expiry" seam is false.** `imageryAlerts` fires from 2 days *before* expiry through the stale period, always naming `order_imagery`; `infoNotExpired` is inclusive and the date arithmetic is shared. One real gap: `sensorNoiseMultiplier` has live consumers but is **not** used by imagery confidence.

## Evidence protocol
- **Source-verified** = exact file/symbol + live caller chain.
- **Runtime-probed** = `node --experimental-strip-types` (Bun shim), canonical opening (`seed:'1'`) with synthetic `extendedSystems.imagery.orders` at `validUntilDay` offsets −5..+12 relative to day 8; direct `imageryAlerts`, `imageryFresh` and `buildObservation`. **No dispatcher probe or provider call.**

## Stage documents
1. [stage-01 — Tool exposure](stage-01-tool-exposure.md)
2. [stage-02 — Date arithmetic](stage-02-date-arithmetic.md)
3. [stage-03 — Reading validity](stage-03-reading-validity.md)
4. [stage-04 — Stale alert timing](stage-04-stale-alert-timing.md)
5. [stage-05 — Enabling tool](stage-05-enabling-tool.md)
6. [stage-06 — Sensor noise](stage-06-sensor-noise.md)
7. [stage-07 — Action](stage-07-action.md)
8. [stage-08 — Evidence and settlement](stage-08-evidence-and-settlement.md)

## Headline findings
See [findings-and-fixes.md](findings-and-fixes.md): 1 Medium (imagery confidence ignores installed sensors), 2 Low (stale alerts drop to `low` and persist indefinitely; end-of-year `validUntilDay` clamp shortens the revisit window), plus verified passes on date arithmetic and pre-expiry alerts.

## Design anchors
`lat.md/information-programs.md#Information dating`, `lat.md/crops.md#Precision imagery and decision support`.
