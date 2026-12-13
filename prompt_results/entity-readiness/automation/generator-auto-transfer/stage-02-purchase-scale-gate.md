# Stage 2 - Purchase and scale gate

**Verdict: Fully functional at the engine; one provider-schema defect (GN-M4).**

## Evidence matrix

| Gate | Result | Evidence class | Evidence |
|---|---|---|---|
| Exposed | Pass | source-verified | `buy_automation`, phase `M/A/E`, no availability gate (`tools/registry/operations.ts:673-715`) |
| Scale gate | Pass trivially | source-verified | `minScale: 0` (`automation-profiles.ts:157`); `scaleForAsset(...) < profile.minScale` cannot fire (`automation-assets.ts:172-174`) |
| `RECORD_CAP_EXCEEDED` | Pass | source-verified | 175-177 |
| `INSUFFICIENT_FUNDS` | Pass | source-verified | 178-180 |
| `AUTO-ASSET-<n>` | Pass | source-verified | 181-193; `core/ids.ts#nextSequenceAfter` (226-242) |
| Single posting | Pass | source-verified | 194-217 |
| `installGenerator(20 kW, 200 L)` | Pass | source-verified | `kind === 'generator_auto_transfer' -> installGenerator(purchased, 20, 200)` (231-240); `power-system.ts#installGenerator` (477-521) sets `generatorKw +20`, `generatorFuelL +200`, `autoTransfer: true` |
| Failed purchase posts nothing | Pass | source-verified | all rejections precede the posting and the install |
| Duplicate | Pass | source-verified | `ALREADY_INSTALLED` (164-171) -> `PRECONDITION_FAILED` + reason + tool (operations.ts:699-713) |
| `linkedId` discoverable | **Fail** | source-verified | read at `operations.ts:688`, filtered from the provider schema by `registry.ts#mutationToolArgKeys` (347-368) |

## Trace

Purchase is reachable from day 1 with 2.8M cash; no herd/field prerequisite. On success the state carries both the asset record and the installed power seam; on failure neither changes.
