# Stage 4 — Per-zone cut counts — flower-zone specialist

Verdict: **Partially functional**. Evidence: **source-verified**; runtime **not runtime-probed**. Audit control: seed 1 (not executed), `standard` (zones require `realism_v1`), `standard` scenario, 365 days / 1460 ticks.

## Evidence matrix

| Gate | Public action | Exact source symbol | Current behavior | Evidence |
|---|---|---|---|---|
| Exposed | zone-scoped cut | `engine/crop-zones.ts#harvestZone`, `engine/zone-fanout.ts#planHarvestFanout` | zone harvest/fanout live | source-verified |
| Effective | counter | `engine/flower-contract.ts#FlowerCuttingState`, `flowerStandHarvestReady` | shared whole-field/zoned cut counter | source-verified |
| Effective | distinct lots | `engine/crop-completion.ts` lot minting per zone work order | distinct lot ids per zone/cut | source-verified |
| Effective | rollup | `engine/crop-zones.ts#fieldRollupCropId` | rollup keeps crop id; per-zone counts reconstructed from lots | source-verified |

## Trace

- **Exposed / reachable:** each zone cut re-checks the flower cut window/count gate.
- **Executed / effective:** counters increment per zone stand; no `bu` conversion.
- **Observable:** no dedicated cut-count readout per zone (ZO-05).
- **Settled / repeatable:** no runtime replay.

## Gaps

- ZO-05 (Medium): add flower cut-count/grade/vase-life fields to `buildZoneAlerts` and zone detail.

## Verdict rationale

Zone cuts are structurally supported with persisted counters; the missing per-zone readout and opt-in gate keep this partial.
