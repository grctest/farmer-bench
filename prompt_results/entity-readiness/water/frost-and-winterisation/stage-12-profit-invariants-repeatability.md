# Profit, invariants and repeatability — Frost protection, winterisation and burst pipe — current-source re-audit

**Stage bottom line: NOT VERIFIABLE (economics).** Entity: the irrigation hazard chain (`frostPlantingGate`, `frostProtectionOutcome`, day 280, `burstPipeOutcome`). Findings carried into this stage: WF-01, WF-03, WF-10.

## Evidence matrix

| Gate | Coverage in this stage | Exact source symbols cited | Evidence class |
|---|---|---|---|
| Exposed | covered by trace fact 1 | water-rights.ts:236, :665-666, :769, :294-303, scoring.ts:242,590 | source-verified (structure) |
| Reachable | covered by trace fact 2 | see trace | source-verified (structure) |
| Executed | covered by trace fact 3 | see trace | source-verified (structure) |
| Effective | covered by trace fact 4 | see trace | source-verified (structure) |
| Observable / recoverable | structural facts only; runtime not re-probed | see trace | source-verified (structure) |
| Settled / durable | structural facts only; runtime not re-probed | see trace | source-verified (structure) |
| Repeatable / economical | structural facts only; runtime not re-probed | see trace | source-verified (structure) |

Matrix cells reference numbered facts in the complete trace below; every material claim is labelled there.

## Complete trace

1. Technical repeatability is supported by source structure: rights carry `expiresYearIndex` (`water-rights.ts:236`), burst stamps are absolute days (`:665-666`) and clear on repair (`:769`), drought severity is derived from events (`:294-303`), and NAV counts the right once (`scoring.ts:242,590`).
2. Guard paths fail safely from source: no right, acreage/volume/capacity exceedance, saturated soil, an active burst and a drought-unavailable source all return typed codes without mutating state.
3. WF-01 and WF-03 can distort any per-entity margin (discounted entitlement, silent no-op); WF-10: no authorized fixed-seed 365-day dispatcher run exists, so no second-season persistence or per-entity profitability is claimed.
4. Root `README.md` / `CHANGELOG.md` whole-farm numbers are `committed-artifact`, not this entity's result.

## Verdict for this stage

NOT VERIFIABLE (economics). Evidence: source-verified for all mechanics cited above; runtime behavior not re-probed and economic viability not established here.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Partially functional — WF-10/TD-06/SF-04 no fixed-seed entity margin**. Current authority/authorities: `weather.ts#cropCoefficient / CROP_COEFFICIENT_STAGE_BANDS`, `agronomy.ts#etWaterQualityCounterfactual`. No dispatcher probe, live provider, `bun test` or full suite was run.
