# Root-crop storage specialist (potatoes and sugar beets) — agent readiness v6
**Overall verdict: Partially functional. Root holding-window alerts and shrink settlement are live; clamp condition remains caller-declared for free. Economic viability: not verifiable.** Evidence class: **source-verified** for current findings; **committed-artifact** for dated references; **runtime-probed: none**; **historical** only where a prior audit is named.


Current-source re-run (rerun3 / batch-047), re-derived from direct reads of current `src/` and `lat.md/`. One overall verdict: **Partially functional**.

Root planting, tending, blight/cure grading, graded lot creation, storage and sale are wired to live Night callers. One High defect remains: the clamp condition that dominates Night spoilage is caller-declared and defaults to `protected` without a protection-specific gate. No runtime success is claimed.

## Technical support

**Functionally wired in current source.** `potatoBlightQuality`, `potatoCureOutcome`, `sugarBeetQuality`, `harvestQualityOverlay` and `advanceStoredCropQuality` have live harvest/Night callers; root weight units and cwt/t conversion are validated. Grain-only drying/bin prep is not applied to root lots (source-verified).

## Economic result

**Not verifiable, with one free-protection defect.** F24-01 can suppress spoilage cost and inflate margin. No fixed-seed run was executed; the committed reference marks seeds 1–3 unprofitable (committed-artifact).

## Scope

Potato and sugar-beet production/storage only; no grain elevator, livestock, apiary or value-added processing except shared storage/sale plumbing.

## Audit frame and evidence labels

seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days. Claims use **source-verified**, **committed-artifact** and **historical**; no claim is **runtime-probed** (no dispatcher probe, test chain, or live model provider was authorized).

## Severity counts

Open findings — Critical 0, High 1, Medium 0, Low 0. Findings now fixed in current source: **none**.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1 | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional |
| 2 | [stage-2-acquisition-and-planting.md](stage-2-acquisition-and-planting.md) | Fully functional |
| 3 | [stage-3-tending.md](stage-3-tending.md) | Fully functional |
| 4 | [stage-4-harvest.md](stage-4-harvest.md) | Fully functional |
| 5 | [stage-5-cure-and-store.md](stage-5-cure-and-store.md) | Partially functional |
| 6 | [stage-6-sale.md](stage-6-sale.md) | Fully functional |
| 7 | [stage-7-profit-and-repeatability.md](stage-7-profit-and-repeatability.md) | Partially functional |

## Top open issues

- **F24-01 (High):** store_root_crop accepts caller-declared clamp condition (default protected) that drives spoilage with no protection-specific gate

## Now-fixed items

- None.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source, 2026-11-30)

**Core gaps:** 1 open finding — F24-01 High. No prior root-storage finding closed this wave.

Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; stage verdicts above were renewed against current `src/`. Runtime behavior was not re-probed.
