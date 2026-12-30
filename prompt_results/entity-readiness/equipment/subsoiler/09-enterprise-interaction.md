# Stage 9 — Interaction with the crop enterprise

**Stage verdict: Partially functional** — the subsoil-to-field-to-crop loop
exists in the engine (deep compaction feeds harvest grading and NAV), but the
public deep-rip path does not reach it (SUB-01), the relief ignores implement
condition (SUB-02), and deep compaction is a scalar seeded from surface
compaction (SUB-05).

## Evidence matrix

| Gate | Source (exact symbol) | Result | Evidence class |
|---|---|---|---|
| Field mutation | `engine/crop-operations.ts#applyFieldOperationCompletion` (till branch) | writes `deepCompaction`, `rootingDepthCm`, `compaction`, `residueKgHa`, `lastTillageYearIndex/Day`, seedbed stamp | source-verified |
| Crop yield | `engine/soil-grading.ts#soilGradingQualityFactor` | `rootingFactor = 1 − 0.08 × deepCompaction + (rootingDepthCm − 60) × 0.0005`, clamped 0.85–1.05, multiplied into harvest grading via `crop-completion-harvest.ts` | source-verified |
| Harvest consumption | `engine/crop-completion-harvest.ts` | reads persisted `field.deepCompaction` / `field.rootingDepthCm` into the grading factor | source-verified |
| Soil NAV | `engine/scoring.ts` | `1 − 0.2 × compaction` and `1 − 0.08 × deepCompaction` feed the soil-quality NAV sub-bucket | source-verified |
| Year carryover | `engine/soil-grading.ts#deepCompactionCarryover` | 90 % per crop year on absolute ordinals; observation alert names `get_soil_report` | source-verified |
| No-till refusal | `tillageSystemForbids` + registry `TILLAGE_SYSTEM_CONFLICT` | a no-till field refuses the `till` order before it exists | source-verified |
| High fuel cost | stage 5 fuel seams | the deep pass adds up to 15 % burn; the cost is charged at refuel and drawn from the tank | source-verified |
| Worn implement | till completion | `conditionFactor` raises surface `compactionRetention` but not `deepRelief` (SUB-02) | source-verified |
| Deep-compaction generation | `applyFieldOperationCompletion` | only writer: `(field.deepCompaction ?? field.compaction ?? 0)`; no traffic or weather path creates a deep layer (SUB-05) | source-verified |
| Public reachability | `start_work_order` schema | deep-rip effect cannot be requested from the provider (SUB-01) | runtime-probed (validation boundary) |

## End-to-end trace

1. **Exposed (broken)** — the deep-rip settings that drive the loop are absent
   from the exported `start_work_order` schema.
2. **Reachable** — an agent can create a `till` order with `depthCm` ≤20 and
   `passes`, which only produces `till_soil` (surface compaction). It cannot
   create `deep_till`.
3. **Executed** — the scheduler completes the order and invokes
   `applyFieldOperationCompletion`; the deep block runs only when
   `effectData.kind === 'deep_till'`.
4. **Effective** — a direct `deep_till` pass reads the persisted compaction,
   reduces `deepCompaction` by `0.55 × deepRelief`, raises `rootingDepthCm`,
   and a later harvest sees the reduced drag in `soilGradingQualityFactor`
   (up to ~8 % yield recovery on a fully compacted subsoil plus rooting-depth
   recovery). A no-till field is refused.
5. **Observable** — `field.deepCompaction`, `rootingDepthCm`,
   `compactionProjection` and the carryover alert are published; the harvest
   quality projection cites the grading factor.
6. **Settled** — the field write persists; `deepCompactionCarryover` carries
   90 % into the next year; no cash is minted beyond the fuel and wear.
7. **Repeatable** — a second year's deep pass reduces the carried value again;
   the no-till refusal is idempotent.

## Notes

- The loop is real at engine level but is **not reachable through tools**;
  this is the core-loop finding SUB-01.
- The subsoiler's fuel bill is charged against the benefit through the tractor
  tank and the per-hour wear; the economic viability of that trade is not
  established (no probe).
- A till completion does not append a `fieldHistory` record (same as the
  chisel-plow audit's CH12-006); noted, not separately ranked.
