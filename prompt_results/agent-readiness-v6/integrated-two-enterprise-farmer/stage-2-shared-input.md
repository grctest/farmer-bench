# Stage 2 — Shared input

Audit frame: `--seed 1` (recorded, not executed) · `standard` · default opening · 365 days. Evidence **source-verified** unless labelled; runtime not re-probed.

Stage verdict: **Fully functional by source**.

## Scope

Cattle+crop: `manage_forage` or a valid hay lot into `manage_livestock action=feed`; bees+crop: `manage_bees action=place` into the live crop pollination factor. Verify exact action names and persisted receiving input.

## Evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | Forage, livestock feed and bee placement actions registered once with real names. | `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries`; `tools/livestock/registry-livestock.ts#manageLivestock`; `tools/livestock/registry-livestock-bees-actions.ts#manageBeesPlace` | source-verified | Pass |
| Reachable | Feed requires feed lots; placement requires hives and crop field. | `engine/forage.ts`; `engine/bees.ts#effectiveHives:672` | source-verified | Pass |
| Executed | Hay lots created/consumed through shared inventory; hive placement persisted. | `forage.ts#applyForageWorkOrderCompletion`; `registry-livestock-bees-actions.ts#manageBeesPlace` | source-verified | Pass |
| Effective | `evaluateRation` consumes feed lots; placed hives read by crop quality/yield at harvest (F19-01 fixed). | `livestock-ration.ts#evaluateRation`; `crop-completion-harvest.ts:1004-1047` | source-verified | Pass |
| Observable / recoverable | No parallel feed economy; exact action names in registry. | `tools/registry/inputs.ts#inputsToolEntries`; `observe.ts#buildObservation` | source-verified | Pass |
| Settled / durable | Inventory consumed exactly once; placement persisted across ticks. | `storage-logistics.ts#consumeInventoryQuantity`; `state/invariants.ts#assertStateInvariants` | source-verified | Pass |
| Repeatable / economical | Second seam cycle structurally available; production economics not probed. | README.md | committed-artifact | Not verifiable |

## Complete trace

- **Public tool / action and schema:** `manage_forage`, `manage_livestock(feed)`, `manage_bees(place)`.
- **Registration / availability predicate:** lots/hives/fields present.
- **Handler:** forage lot creation/feed consumption or hive placement.
- **Engine mutation:** inventory/hive state persisted.
- **Scheduler / Night caller:** forage work orders via scheduler; pollination read at harvest.
- **Persisted state / invariants:** mixed-domain invariants after mutation.
- **Observation / alert:** feed/pollination notices.
- **Ledger / NAV / settlement:** feed cost posted once; no duplicate credit.

## Positive path

Place hives in a crop field; assert pollination factor at harvest reflects `effectiveHives` (F19-01 fixed).

## Negative / guard path

Feed without a lot or place hives without a field; assert typed rejection with unchanged inventory.

## Findings raised in this stage

None (F19-01 re-verified fixed). See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence caveat

Source-only at `b170effb`; runtime **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/apiary-quality.ts#driftExposureForPlacement`, `src/farmbench/engine/bees.ts#colonyWaterHaulCostCents`, `src/farmbench/engine/agronomy.ts#waterStressKyDiagnostics`. Historical stage analysis above is retained; no runtime probe was run.
