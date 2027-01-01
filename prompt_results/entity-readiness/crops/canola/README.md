# The canola-field farmer — FarmBench individual-entity audit

Source-first audit of the spring canola entity (`canola`, "Canola/rapeseed (spring type)") against `prompts/plan-prompt/crops-08-canola.md`. Re-derived from the current tree on 2026-12-29. No runtime probe was executed (no operator authorization); runtime behaviour is marked not re-probed.

## Overall verdict

**Fully enforced in source and regression-tested** (technical support) — **Not verifiable** (economic result, no fixed-seed 365-day runtime probe).

- Technical support: all findings CAN-A01..CAN-A10 are **Implemented and verified**. The full canola loop is wired and now includes the canola Sclerotinia pest profile and harvest settlement (whole-field and zoned), the Jul 25–Aug 15 harvest-window block, the unharvested-canola carry-over marker, a pre-loss silo-heating alert, the legume-credit advisory fix, the calibrated Apr 1–15 planting window, the 0.8 unsigned contract fallback, split-N guidance at the 80 lb/ac reference, and the catalog-matching fallback price. Every finding has a positive and negative regression in `tests/unit/engine/canola-entity-audit.test.ts`. See the "Implementation status" section in [findings-and-fixes.md](findings-and-fixes.md).
- Economic result: not verified. No fixed-seed 365-day probe was run; source arithmetic bounds but does not establish realised cash/NAV. (No reference/golden artifact was regenerated; canola-relevant committed artifacts may be stale for the new contract-fallback and calibrated-window behaviour.)

## Run identity assumed for source checks

- Seed: fixed `1` (default fixture; no runtime run).
- Ruleset: `standard`; spatial defaults per `run-config.ts#SPATIAL_DEFAULTS`.
- Opening scenario: `buildStartingState` (`scenario.ts:522`) — one 40-acre field `F-001`, no crop stand, no opening history, empty apiary.
- Horizon: 365 days. Second-season/rotation claims are source-traced only.

## Evidence classes used

- **source-verified** — read from current `src/`/`lat.md/`/catalog JSON on 2026-12-29.
- **committed-artifact** — catalog JSON and the committed `tests/unit/entity-readiness/crops-canola.test.ts` (CAN-01..18).
- **runtime-probed** — none.
- **historical** — only where a previous report is explicitly named.

## Findings summary

| Id | Severity | Summary |
|---|---|---|
| [CAN-A01](findings-and-fixes.md#can-a01) | High | Canola has no pest/disease profile and is excluded from the Sclerotinia harvest settlement. |
| [CAN-A02](findings-and-fixes.md#can-a02) | Medium | No unharvested-canola field-history carry-over marker. |
| [CAN-A03](findings-and-fixes.md#can-a03) | Medium | No proactive pre-loss silo-heating alert (readout exists only in `get_storage_status`). |
| [CAN-A04](findings-and-fixes.md#can-a04) | Medium | Field advisory reports a preceding-legume N credit for a canola stand. |
| [CAN-A05](findings-and-fixes.md#can-a05) | Medium | Canola's Jul 25–Aug 15 harvest window is not enforced by `harvestWindowBlock`. |
| [CAN-A06](findings-and-fixes.md#can-a06) | Low | Canola omitted from `CALIBRATED_PLANTING_WINDOWS`; window collapses without a catalog. |
| [CAN-A07](findings-and-fixes.md#can-a07) | Low | Catalog-less `DEFAULT_PRICE_PROFILES.canola` is 1,800¢/bu vs catalog 1,050¢/bu. |
| [CAN-A08](findings-and-fixes.md#can-a08) | Low | Canola is absent from `CONTRACT_DISCOUNTED_CROPS`, so no 0.8 harvest fallback. |
| [CAN-A09](findings-and-fixes.md#can-a09) | Low | Canola 80 lb/ac N reference is published but has no split-N guidance path. |
| [CAN-A10](findings-and-fixes.md#can-a10) | Low | Stand-count verification creates an unseeded replant follow-up order. |

Resolved / not findings: the canola `sclerotinia` host-group row is present in current source (the prompt's "remaining caveat" no longer applies); the 0.65 final-stand fraction reaches realised yield; the +2% legume quality credit is excluded; `fs25_boosted` pollination has a live yield caller.

## Report contents

- [stages.md](stages.md) — stage-by-stage verdict index
- [stage-01-identity-catalog-discovery.md](stage-01-identity-catalog-discovery.md)
- [stage-02-site-and-soil.md](stage-02-site-and-soil.md)
- [stage-03-nutrition.md](stage-03-nutrition.md)
- [stage-04-weather-and-pollination.md](stage-04-weather-and-pollination.md)
- [stage-05-management-practices.md](stage-05-management-practices.md)
- [stage-06-planting-calendar.md](stage-06-planting-calendar.md)
- [stage-07-growth-and-monitoring.md](stage-07-growth-and-monitoring.md)
- [stage-08-harvest-timing.md](stage-08-harvest-timing.md)
- [stage-09-harvest-execution-and-grading.md](stage-09-harvest-execution-and-grading.md)
- [stage-10-sale-economics.md](stage-10-sale-economics.md)
- [stage-11-storage.md](stage-11-storage.md)
- [stage-12-unsellable-output.md](stage-12-unsellable-output.md)
- [stage-13-profit-repeatability.md](stage-13-profit-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)
