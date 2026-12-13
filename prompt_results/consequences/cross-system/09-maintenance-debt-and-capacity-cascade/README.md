# Consequence audit 09 — maintenance debt and capacity cascade

Scope: how deferred upkeep becomes breakdown, missed windows, lost enterprise capacity and revenue loss; from an overdue service or skipped repair through a degraded machine, a queue stall, a shared crew/machine capacity loss, a replacement decision and debt carried into the next season.

## Run identity

| Field | Value |
|---|---|
| Seed | 1 (repeats 2, 3) |
| Ruleset | `realism_v1` (sole resolved ruleset; the deferred-upkeep Night observer runs in it) |
| Opening scenario | `standard` |
| Observability / detail | `full`; livestock detail requested `herd`, engine default `individual` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730 for deferred-upkeep debt, replacement lead time and year-boundary claims |
| Runtime | **Not re-probed.** No dispatcher probe authorized. No tests, lint, typecheck, `lat check` or providers run. |

Evidence classes: **source-verified**, **committed-artifact**, **historical**. No runtime-probed claim.

## Overall verdict

**Partially functional.**

- Technical support: wear, service clocks, breakdown gating, repair downtime, parts lead time, resume-on-repair, capacity derivation and deferred-upkeep accrual are all live and persisted. The economic integrity of the repair price is not: the direct `repair_machine` quote collapses toward one cent at low condition (F09-01) while the shop path prices the same gain from the full-condition basis, and the Night maintenance pass restores condition to 100 for a flat fee (F09-02).
- Economic result: breakdowns and neglect are real (bounded hazard, real pauses, real debt), but recovery is mispriced in the farm's favour at low condition, so the maintenance-debt cascade is not economically honest end to end.

Severity counts: **1 High, 1 Medium, 1 Low.**

## Coverage caveats

- Source-only: no seeded breakdown, auction or 730-day debt observation.
- Catalog `equipmentId` values are named only where the source names them; instance ids (`M-*`) are state-derived and not invented here.
- Prior runs in this folder were replaced and not carried forward as truth.

## Deliverables

`gate-01`..`gate-10`, `causal-chain-matrix.md`, `findings-and-fixes.md`, `verification.md`.
