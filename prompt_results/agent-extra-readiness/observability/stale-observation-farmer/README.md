# The stale-observation farmer - audit report

Prompt: `prompts/extra-prompts/observability/09-stale-observation-farmer.md`
Lens: the agent can distinguish fresh from stale readings before acting.
Project: `/workspace/farmer-bench`.
Evidence: **source-only**. No dispatcher probe, no live model, no app run. Runtime
behavior is *not re-probed* (see [verification.md](verification.md)).

## Overall verdict

**FUNCTIONAL - freshness is live and correctly timed, with one Medium dead end.**

The 365-day information algebra is one shared implementation
(`infoNotExpired` is inclusive, `offsetInfoDays` is signed and clamped), imagery
expiry is derived from the order date plus the product revisit band, and
`imageryAlerts` fires *before*, at, and after expiry - not only after it. Every
imagery alert carries `enablingTool: order_imagery`, and a stale prescription
names `order_imagery` while a missing-zone rejection names `soil_test`.
`sensorNoiseMultiplier` has real installed-sensor callers and the imagery
confidence is computed from its multiplier.

The Medium defect is the retained-order cap: imagery orders are capped at 12
and never pruned, so after 12 lifetime purchases `order_imagery` fails forever
and the ecosystem-market imagery evidence guard can no longer find a reading.
Three Low findings cover an inverted stale/expiring severity, a year-boundary
fallback for legacy orders without a stored expiry year, and a nominal
"per-zone" prescription with no applied marker (repeat applications charge
again).

Economic result: not assessed as a profitability question - the lens is
freshness correctness.

## Findings summary

| id | severity | title |
|----|----------|-------|
| SO-01 | Medium | Imagery orders are capped at 12 with no eviction - imagery dies permanently |
| SO-02 | Low | Stale/expiring severity is inverted and the `stale` count conflates both |
| SO-03 | Low | Legacy orders without `validUntilYearIndex` expire across a year boundary early |
| SO-04 | Low | Prescription is nominally per-zone and has no applied marker (repeat charge) |
| SO-05 | Info | Alert message text omits the tool name; only the structured field carries it |

Counts: 0 High, 1 Medium, 3 Low, 1 Info. Details and exact fixes in
[findings-and-fixes.md](findings-and-fixes.md).

## Stage documents

| stage (prompt section 3) | document |
|---|---|
| 1 Tool exposure | [01-tool-exposure.md](01-tool-exposure.md) |
| 2 Date arithmetic | [02-date-arithmetic.md](02-date-arithmetic.md) |
| 3 Reading validity | [03-reading-validity.md](03-reading-validity.md) |
| 4 Stale alert timing | [04-stale-alert-timing.md](04-stale-alert-timing.md) |
| 5 Enabling tool | [05-enabling-tool.md](05-enabling-tool.md) |
| 6 Sensor noise | [06-sensor-noise.md](06-sensor-noise.md) |
| 7 Action | [07-action.md](07-action.md) |
| 8 Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) |

## Key design documents

- `lat.md/information-programs.md#Information dating`
- `lat.md/crops.md#Precision imagery and decision support`
- `lat.md/information-programs.md#Sensors and subscriptions`
- `README.md` (project root)
