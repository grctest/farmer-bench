# Stage 3 — Shared field and rotation — mixed flower + oilseed farmer

Verdict: **Functional (source-only)**. Evidence: **source-verified**; runtime **not runtime-probed**. Audit control: seed 1 (not executed), `standard`, `standard` scenario, 365 days / 1460 ticks.

## Evidence matrix

| Gate | Public action | Exact source symbol | Current behavior | Evidence |
|---|---|---|---|---|
| Exposed | `record_crop_plan` | `engine/crop-plan.ts#recordCropPlan` | plan records live | source-verified |
| Effective | rotation | `engine/field-history.ts#withFieldHistory`, `#rotationAcceptance`, `#yearsSinceHistoryCrop`, `#rotationDiversityIndex` | shared field history, one write per crop year | source-verified |
| Settled | invariants | `engine/state/invariants-extra.ts#assertHistoryAndGradedLots` | history/graded-lot guards | source-verified |

## Trace

- **Exposed / reachable:** both blocks write to the same field-history seam.
- **Executed / effective:** rotation acceptance is keyed on history crop ids; no double-applied penalty source-verified.
- **Observable:** a tight sunflower sequence is visible via history reads.
- **Settled / durable:** `applyFlowerHarvestCompletion` writes history once per crop year.
- **Repeatable:** no runtime replay.

## Gaps

- None specific to this stage; no flower rotation penalty special-case (not required by the prompt).

## Verdict rationale

Shared rotation/history is fully present in source; "functional" is qualified as source-only.
