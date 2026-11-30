# Planting-window farmer — agent readiness v6
**Overall verdict: Partially functional. Planting coverage is now state-derived; replant advice still trusts caller stand values and one tool citation is stale. Economic viability: not verifiable.** Evidence class: **source-verified** for current findings; **committed-artifact** for dated references; **runtime-probed: none**; **historical** only where a prior audit is named.


Current-source re-run (rerun3 / batch-047), re-derived from direct reads of current `src/` and `lat.md/`. One overall verdict: **Partially functional**.

Planting windows, soil-temperature/frost gates, damage/replant advice, insurance filing and heat-at-flowering are wired to live callers. A formerly High defect that let a caller override final-planting coverage is now FIXED; a Medium replant-advice truth defect and a Low stale-citation issue remain. No runtime success is claimed.

## Technical support

**Functionally wired in current source.** `finalPlantingOverride` is now rejected with `VALIDATION_ERROR` at the work-order boundary and the past-final warning is unconditional (V28-01 fixed); `finalPlantingCoverage` still carries a dead `override` parameter with no live caller. `getReplantAdvice` still prefers caller truth (V28-02) and coverage-owner citations are stale (V28-03) (source-verified).

## Economic result

**Not verifiable, with one advisory-truth defect.** V28-02 can mislead replant decisions; the coverage penalty itself is now enforced. No fixed-seed run was executed; the committed reference marks seeds 1–3 unprofitable (committed-artifact).

## Scope

Planting-timing strategy only; no fertility optimization, grain marketing or livestock. The calendar is the edge.

## Audit frame and evidence labels

seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days. Claims use **source-verified**, **committed-artifact** and **historical**; no claim is **runtime-probed** (no dispatcher probe, test chain, or live model provider was authorized).

## Severity counts

Open findings — Critical 0, High 0, Medium 1, Low 1. Findings now fixed in current source: **V28-01**.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional |
| 2 | [stage-2-window-planning.md](stage-2-window-planning.md) | Fully functional |
| 3 | [stage-3-planting-execution.md](stage-3-planting-execution.md) | Fully functional |
| 4 | [stage-4-damage-replant.md](stage-4-damage-replant.md) | Partially functional |
| 5 | [stage-5-coverage-protection.md](stage-5-coverage-protection.md) | Partially functional (Low doc drift) |
| 6 | [stage-6-heat-flowering.md](stage-6-heat-flowering.md) | Fully functional |
| 7 | [stage-7-profit.md](stage-7-profit.md) | Partially functional |

## Top open issues

- **V28-02 (Medium):** get_replant_advice lets a caller planting day and rain override persisted stand truth
- **V28-03 (Low):** coverage tools cited under stale registry owners in prompt/doc map

## Now-fixed items

- **V28-01 (was High):** caller final-planting override is now rejected; coverage penalty enforced

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source, 2026-11-30)

**Core gaps:** 2 open findings — V28-02 Medium; V28-03 Low. V28-01 (High) resolved.

Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; stage verdicts above were renewed against current `src/`. Runtime behavior was not re-probed.
