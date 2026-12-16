# Root-crop storage farmer - v6 readiness audit

Prompt: `prompts/scenario-prompts/24-root-crop-storage-farmer.md`.

## Recorded setup

- Seed: `24`; ruleset `realism_v1`; opening `standard`; horizon 365 days / 1,460 ticks; livestock detail `individual`.
- Persona: potatoes and sugar beets - plant, tend blight, harvest graded root lots, cure/store, monitor decay, sell through supported channels.
- Runtime: **not re-probed** - no dispatcher run, no provider, no test suite.

Evidence classes: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical**.

## Overall verdict

- Technical support: **Partially functional**. Root quality, harvest transfer, storage and Night decay are wired on one shrink path, but `store_root_crop` persists a caller-chosen protected clamp without the priced `protect_clamp` charge (F24-01).
- Economic result: **Not established** - no 365-day run; root prices and storage losses are provisional bands.

## Documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional |
| 2 Acquisition and planting | [stage-2-acquisition-planting.md](stage-2-acquisition-planting.md) | Fully functional |
| 3 Tending | [stage-3-tending.md](stage-3-tending.md) | Fully functional |
| 4 Harvest | [stage-4-harvest.md](stage-4-harvest.md) | Fully functional |
| 5 Cure and store | [stage-5-cure-store.md](stage-5-cure-store.md) | Partially functional (F24-01) |
| 6 Sale | [stage-6-sale.md](stage-6-sale.md) | Fully functional |
| 7 Profit and repeatability | [stage-7-profit-repeatability.md](stage-7-profit-repeatability.md) | Technically supported; economics not established |
| - | [findings-and-fixes.md](findings-and-fixes.md) | 1 High (F24-01 retained) |
| - | [verification.md](verification.md) | Symbols checked and limits |
