# The flower-zone specialist farmer — agentic-readiness audit (v6 re-run)

Audit control: seed **1** (recorded, not executed); ruleset **`standard`** (zones require opt-in `realism_v1`); opening scenario `standard`; horizon 365 days / 1460 ticks. No probe or live provider (no authorization) — runtime **not runtime-probed**. Evidence **source-verified**, **committed-artifact** or **historical**.

## Overall verdict

- **Technical support: Partially functional.** Zones are implemented for crops generally (`createFieldZones`, `plantZone`, `harvestZone`, `planPlantFanout`, `planHarvestFanout`, `fieldRollupCropId`, `fieldZonesYieldFactor`), and flowers are valid crops with bunch units and cut-window parity mirrored across whole-field/zoned harvest. But zones are `realism_v1`-gated (not `standard`), and there is no flower cut-count/grade/vase-life zone alert, no flower heat rule, and no cull outlet. No runtime replay.
- **Economic viability: Not verifiable.** Per-zone labor/revenue reconciliation needs a fixed-seed run; flower prices are provisional (committed-artifact).

## Premise correction (source-verified)

Flowers are implemented; `lat.md/flowers.md` is the design map. Zone capabilities are real but opt-in.

## Severity counts — Critical 0, High 3, Medium 2, Low 0

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Zone setup | Functional (source-only, `realism_v1`) | [stage-2-zone-setup.md](stage-2-zone-setup.md) |
| 3 Per-zone planting | Partially functional | [stage-3-per-zone-planting.md](stage-3-per-zone-planting.md) |
| 4 Per-zone cut counts | Partially functional | [stage-4-per-zone-cut-counts.md](stage-4-per-zone-cut-counts.md) |
| 5 Units and quality per zone | Partially functional | [stage-5-units-and-quality-per-zone.md](stage-5-units-and-quality-per-zone.md) |
| 6 Lot IDs and no bushel fallback | Partially functional | [stage-6-lot-ids-and-no-bushel-fallback.md](stage-6-lot-ids-and-no-bushel-fallback.md) |
| 7 Repeat-cut parity | Partially functional | [stage-7-repeat-cut-parity.md](stage-7-repeat-cut-parity.md) |
| 8 Observation, durability and profit | Not verifiable | [stage-8-observation-durability-and-profit.md](stage-8-observation-durability-and-profit.md) |

## Top open issues

1. **ZO-04 (High):** zone path is `realism_v1`-gated; unreachable as canonical under `standard`.
2. **ZO-06 (High):** no cull outlet for zone-cut rejects.
3. **ZO-05 (Medium):** no flower cut-count/grade/vase-life zone alerts.

Now-fixed: **AUD-03** (`sell_direct` standing block live).

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
