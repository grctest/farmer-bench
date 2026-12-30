# Stage 4 — Relief

> Do tillage, freeze-thaw and rooting relieve the documented share of compaction, and does a deep ripping pass bind to a real work order?

## What the docs promise

- `lat.md/crops.md#Tillage strategy and field plans` — `TILLAGE_POLICIES` publishes per-system fuel, erosion, residue and compaction multipliers; "residue and compaction effects also settle per tick without a till pass"; "a `till` order on a no-till field is refused".
- `lat.md/enterprise-economics.md` — `compactionYieldFactor` floors at 0.75; the grading fold includes a rooting-depth factor and deep compaction.
- `lat.md/crops.md#Yield and harvest` — deep compaction and rooting depth feed `soilGradingQualityFactor`.
- `lat.md/environmental-systems.md` — `deepCompactionCarryover` clamps the carried factor across day 365 and surfaces as an alert.

## Tillage pass relief (whole-field path)

`src/farmbench/engine/crop-operations.ts` has two relief channels on a till pass:

- `compactionRetention = min(1, 0.7 - seedbedQuality * 0.15 + (1 - conditionFactor) * 0.15)` and `relieved = wetBase * (compactionRetention / depthFactor) * policy.compactionFactor`, with `compacted = min(1, relieved + uplift)`.
- `deepCompaction = clamp((field.deepCompaction ?? field.compaction ?? 0) * (1 - 0.55 * deepRelief) + uplift * 0.15)` and `rootingDepthCm = round(max(field.rootingDepthCm ?? 60, 60 + deepRelief * 60))`.

Probe `relief.deepRip` (engine-path handler control, 45 cm depth, 30 cm shank spacing, field compaction 0.5, deep compaction 0.6, rooting 60):

| State | Before | After |
|---|---|---|
| `compaction` | 0.5 | `0.2333` |
| `deepCompaction` | 0.6 | `0.27` (45 cm → `deepRelief = 1`) |
| `rootingDepthCm` | 60 | `120` |

The relief math composes as documented (`0.6 × (1 − 0.55) = 0.27`; `0.5 × 0.7 / 1.5 = 0.2333`; `60 + 1 × 60 = 120`).

## Deep-rip work order is not reachable through the public tool (High)

`planDeepTillEffect` in `src/farmbench/tools/registry-work-orders.ts` reads `deepDepthMm/deep_depth_mm`, `deepDepthIn/deep_depth_in`, `deepDepthCm/deep_depth_cm`, `shankSpacingCm/shank_spacing_cm/spacingCm/spacing_cm` and builds the `deep_till` effect (`{kind:'deep_till', workingDepthCm, shankSpacingCm, passes}`). `start_work_order`'s `inputSchema` (built with `schemaWithExtraArgs('start_work_order', 'scheduler', {...})` in `src/farmbench/tools/registry/scheduler.ts:353`) only adds `requiredAttachmentId`, `attachmentKind`, `depthCm` and `passes`.

Probe:

- `start_work_order {operation:'till', deepDepthCm:45, shankSpacingCm:30}` → **`VALIDATION_ERROR`** with two `"must NOT have additional properties"` issues.
- `deep_depth_cm`, `shank_spacing_cm`, `deepDepthMm`, `deep_depth_in`, `spacing_cm` → all rejected the same way.
- Invoking the same handler directly (`findTool('start_work_order').invoke(state, args, {catalog})`, as the existing `equipment-subsoiler` unit test does) → `OK`, `effectData.kind = 'deep_till'`; the order then completes through the dispatcher and applies the relief above.

The public dispatcher surface therefore has no way to create a deep-rip pass: the deep relief path is effectively unreachable for an AI agent.

## Deep-rip + no-till

`tillageSystem: 'no_till'` returns `TILLAGE_SYSTEM_CONFLICT` (`NO_TILL_FORBIDS_TILL`) from `start_work_order {operation:'till'}`. Because deep ripping is created as a `till` order, a no-till field cannot be deep-ripped even though subsoiling is conceptually a separate pass. This is a behavioural consequence of routing `deep_till` through the `till` operation.

## Freeze-thaw and biology

- Per tick (4/day), `tillagePolicySettlement` (`src/farmbench/engine/tillage-policy.ts`) multiplies `field.compaction` by `1 - 0.02 × (1 - policy.compactionFactor)` only when `field.tillageSystem` is set. Probe:

| `tillageSystem` | compaction 0.5 after one tick |
|---|---|
| `undefined` (default) | `0.5` (no change) |
| `conventional` (factor 1.0) | `0.5` (no change) |
| `no_till` (factor 0.7) | `0.497` |

  `no_till` therefore decays surface compaction by `0.994` per tick — `0.994^1460 ≈ 0.00015` across a 365-day year, i.e. it erases compaction almost entirely, while conventional gets none. This inverts the physical direction (low `compactionFactor` means "passes create less compaction", not "soil self-heals faster") and the per-tick rate is extreme.

- The agronomy Night pass (`src/farmbench/engine/agronomy.ts`, the `settledTillage.compaction` branch) multiplies by `0.999` when `liveWfps < DENITRIFICATION_ONSET_WFPS` (0.5) and by `1` otherwise. A field sitting at field capacity (WFPS 0.5 for loam) or wetter gets no freeze-thaw/biology relief; only drier-than-field-capacity fields self-heal by 0.1%/night.

- `deepCompactionCarryover` computes the 0.9/year carry exactly (probe: 0.6 over one crop-year → 0.54), and `deepCompactionCarryoverAlerts` surfaces it. No state write applies the carryover at a year boundary — the stored `deepCompaction` is never reduced by it, so the reported "carried" number is disclosure only. Within the 365-day horizon no rollover occurs, so this is not observable in one season.

- A shallow till pass seeds `deepCompaction` from the surface: `(field.deepCompaction ?? field.compaction ?? 0)`. On a field that has surface compaction but no subsoil record (the default state), one shallow till copies the surface value into `deepCompaction`, which then charges `1 - 0.08 × deepCompaction` in `soilGradingQualityFactor` even though no subsoil pass happened.

## What works

- The whole-field till relief arithmetic is correct and deterministic once a pass is applied with a real `effectData` and prior compaction.
- `deep_till` relief and rooting-depth extension work correctly when the handler builds the order (engine control: 0.6 → 0.27 deep, 60 → 120 cm root).
- The per-tick policy settlement is wired into `agronomy-field-weather.ts#settleFieldWeatherAndSoil` and produces the expected per-tick multiplier.

## What is broken / missing for an agent

1. Deep-rip orders cannot be created via the public `start_work_order` schema (argument schema missing all deep-rip keys).
2. The per-tick `no_till` relief over-corrects by orders of magnitude and the direction is inverted; default (conventional/undefined) gets zero per-tick relief.
3. Freeze-thaw/biology relief is skipped at or above field capacity (WFPS 0.5) — the wet states where compaction is created.
4. A shallow till creates a deep-compaction record from surface compaction.
5. `deepCompactionCarryover` has no writer; the persisted value never decays across a year boundary.
6. `no_till` fields cannot deep-rip at all.

## Fixes

- Add the deep-rip keys to `start_work_order`'s `inputSchema` (or the shared fallback arg table): `deepDepthCm`, `deep_depth_cm`, `deepDepthMm`, `deep_depth_mm`, `deepDepthIn`, `deep_depth_in`, `shankSpacingCm`, `shank_spacing_cm`, `spacingCm`, `spacing_cm` with the `MACHINE_PHYSICS_BOUNDS` ranges.
- Replace the `0.02 × (1 - compactionFactor)` per-tick relief in `tillage-policy.ts#tillagePolicySettlement` with a small documented daily/nightly relief independent of the per-pass `compactionFactor` (or at least apply it once per Night, not four times a day).
- Run the Night freeze-thaw relief from a moisture-relative band (e.g. PAW < 0.85) instead of WFPS < 0.5, or scale it to a thaw/freeze event in `weather.ts`.
- Only set `deepCompaction` from the previous `deepCompaction` value (not `field.compaction`) outside a validated `deep_till` pass; keep the shallow pass from creating a subsoil penalty.
- Apply `deepCompactionCarryover` at the year rollover (or mark the alert advisory-only).

## Evidence

- `runtime-probed`: `probes/probe-wet-traffic-compaction.seed1.out` → `relief` (public `VALIDATION_ERROR`, handler `deep_till` result, no-till conflict, `tillagePolicy`).
- `source-verified`: `src/farmbench/engine/crop-operations.ts` (till branch), `src/farmbench/engine/tillage-policy.ts#tillagePolicySettlement`, `src/farmbench/engine/agronomy.ts` (night compaction branch), `src/farmbench/engine/soil-grading.ts#deepCompactionCarryover`, `src/farmbench/tools/registry-work-orders.ts#planDeepTillEffect`, `src/farmbench/tools/registry/scheduler.ts#start_work_order`, `src/farmbench/engine/scheduler/zone-commit.ts#applyZoneCompletion`.
- `lat.md` anchors: `crops.md#Tillage strategy and field plans`, `crops.md#Yield and harvest`, `enterprise-economics.md`, `environmental-systems.md`, `spatial-internals.md`.
