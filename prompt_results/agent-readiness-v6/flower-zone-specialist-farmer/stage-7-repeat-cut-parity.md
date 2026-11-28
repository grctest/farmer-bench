# Stage 7 — Repeat-cut parity — flower-zone specialist

Verdict: **Partially functional**. Evidence: **source-verified**; runtime **not runtime-probed**. Audit control: seed 1 (not executed), `standard` (zones require `realism_v1`), `standard` scenario, 365 days / 1460 ticks.

## Evidence matrix

| Gate | Public action | Exact source symbol | Current behavior | Evidence |
|---|---|---|---|---|
| Repeatable | second cut per zone | `engine/crop-zones.ts#harvestZone`, `engine/flower-contract.ts#flowerStandHarvestReady` | each zone stand has its own persisted cut counter | source-verified |
| Effective | parity | `engine/flower-contract.ts#FlowerCuttingState`, `flowerCutWindowAllows` | same catalog windows/counts across zones | source-verified |
| Executed | scheduler | `engine/scheduler/index.ts#runScheduler` | zone work orders schedule under `realism_v1` | source-verified |
| Observable | comparison | `engine/zone-observability.ts#buildZoneAlerts` | parity must be reconstructed from lots (ZO-05) | source-verified |

## Trace

- **Exposed / reachable:** a second cut in each zone re-enters the same gated functions.
- **Executed / effective:** counts/grade/lot structure are comparable by construction; no first-cut-only implementation in source.
- **Observable:** no direct per-zone cut readout.
- **Settled / repeatable:** no runtime replay.

## Gaps

- ZO-05 (Medium) no per-zone cut readout; ZO-04 (High) opt-in gate.

## Verdict rationale

Repeat-cut parity is structurally supported; the missing readout and unprobed runtime prevent "fully functional".
