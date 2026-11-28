# Stage 3 — Per-zone planting — flower-zone specialist

Verdict: **Partially functional**. Evidence: **source-verified**; runtime **not runtime-probed**. Audit control: seed 1 (not executed), `standard` (zones require `realism_v1`), `standard` scenario, 365 days / 1460 ticks.

## Evidence matrix

| Gate | Public action | Exact source symbol | Current behavior | Evidence |
|---|---|---|---|---|
| Exposed | zone-scoped plant | `engine/crop-zones.ts#plantZone`, `#validateZonePlant`, `engine/zone-fanout.ts#parseZoneScope`, `#planPlantFanout` | zone plant/fanout live under `realism_v1` | source-verified |
| Executed | work-order binding | `tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder` | qualified binding, not silent helper | source-verified |
| Effective | acre / seed units | `validateZonePlant`, `catalog/seed-populations.ts#seedRateSeedsPerAcre` | bounds and per-acre seed units | source-verified |
| Effective | mixed zones | `engine/zone-fanout.ts#mixedFieldNotice` | notice when zones disagree; no flower-specific rule | source-verified |

## Trace

- **Exposed / reachable:** per-zone planting routes through the fanout and work-order binder.
- **Executed / effective:** validateZonePlant enforces bounds; flower crops carry cut plans via `createFlowerCuttingState`.
- **Observable:** `mixedFieldNotice` generic; no flower-specific note.
- **Settled / repeatable:** no runtime replay.

## Gaps

- ZO-04 (High) ruleset gating; AUD-02 (Medium) heat rule not flower-aware.

## Verdict rationale

Per-zone planting mechanics are present; partial due to the opt-in gate and no runtime probe.
