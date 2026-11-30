# Irrigation and water-rights farmer — agent readiness v6
**Overall verdict: Partially functional. Water rights, setbacks and Night operations are live; zoned irrigation under-waters relative to the charged volume. Economic viability: not verifiable.** Evidence class: **source-verified** for current findings; **committed-artifact** for dated references; **runtime-probed: none**; **historical** only where a prior audit is named.


Current-source re-run (rerun3 / batch-047), re-derived from direct reads of current `src/` and `lat.md/`. One overall verdict: **Partially functional**.

Water rights, irrigation scheduling, VRI/fertigation, frost/winter operations and Night hazard resolution are wired to live callers. One High defect remains: VRI divides ordered depth by zone acreage while charges use the full amount, silently under-watering zoned fields. No runtime success is claimed.

## Technical support

**Functionally wired in current source.** `buy_water_right` handler-computes price, `applyIrrigateCompletion` charges rights/energy, `advanceWaterOpsNight` and frost resolution have live Night callers, and paired `schedule_fertigation` orders share an activation path. The VRI depth formula is the defect (source-verified).

## Economic result

**Not verifiable, with one under-watering defect.** F27-01 can make zoned irrigation less effective per unit paid. No fixed-seed run was executed; the committed reference marks seeds 1–3 unprofitable (committed-artifact).

## Scope

Constrained-water irrigation strategy only; no land expansion, livestock water beyond stock checks, or market trading. Water available but capacity-limited.

## Audit frame and evidence labels

seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days. Claims use **source-verified**, **committed-artifact** and **historical**; no claim is **runtime-probed** (no dispatcher probe, test chain, or live model provider was authorized).

## Severity counts

Open findings — Critical 0, High 1, Medium 0, Low 0. Findings now fixed in current source: **none**.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional |
| 2 | [stage-2-rights.md](stage-2-rights.md) | Fully functional |
| 3 | [stage-3-scheduling.md](stage-3-scheduling.md) | Fully functional |
| 4 | [stage-4-precision-water.md](stage-4-precision-water.md) | Partially functional |
| 5 | [stage-5-frost-winter.md](stage-5-frost-winter.md) | Fully functional |
| 6 | [stage-6-settlement.md](stage-6-settlement.md) | Partially functional |
| 7 | [stage-7-profit.md](stage-7-profit.md) | Partially functional |

## Top open issues

- **F27-01 (High):** VRI zone depths divide ordered mm by acreage while charges use full appliedMm, under-watering zoned fields

## Now-fixed items

- None.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source, 2026-11-30)

**Core gaps:** 1 open finding — F27-01 High. No prior irrigation finding closed this wave.

Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; stage verdicts above were renewed against current `src/`. Runtime behavior was not re-probed.
