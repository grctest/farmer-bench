# Stages 1–2: Identity/state and live dynamics

Setup: seed 42, current ruleset, standard diversified farm, 365 days. Runtime not re-probed.

## Stage 1 — Identity and state

The seedbank is persisted per field as `weedSeedbank?: number` on `FieldState`
(`src/farmbench/engine/state/field-state.ts:114`). It is not caller-supplied on the
public surface: reads come from persisted state. Defaults come from
`DEFAULT_WEED_SEEDBANK = 0.15` (`src/farmbench/engine/application-constraints.ts:876`).
The stage band is derived from state, not from a label:
`weedStageFromSeedbank` clamps and maps to `small|medium|large`
(`application-constraints.ts:882-890`).

The bound is enforced by `assertFieldChemicalState`, which rejects a
`weedSeedbank` outside 0..1 (`src/farmbench/engine/state/invariants.ts:624-642`).
Zone-level seedbanks are separately bounded
(`src/farmbench/engine/state/invariants-advanced-systems.ts:258`).

Exposure through `get_field_status` is real: `weedRiskView` reports `seedbank`,
`stage`, `carryover`, `resistance`, a three-season projection and alerts
(`src/farmbench/tools/registry/observability.ts:390-455`), and `get_field_status`
returns `weedRisk: weedRiskView(state, field)`
(`observability.ts:598`). The command-line view deliberately shows a bounded
`weedPressure` band rather than the raw seedbank
(`src/farmbench/engine/observe-views.ts:2154-2171`).

Verdict for stage 1: **fully functional** (catalog/engine-derived, bounded,
state-derived read).

## Stage 2 — Dynamics and live callers

`advanceWeedSeedbank` (`src/farmbench/engine/soil.ts:1249-1266`) implements exactly
the prompt's law: `growth = (escaped ? 0.06 : 0.01) * days`, `control = controlled ? 0.18 : 0`,
`cover = coverCrop ? 0.05 * days : 0`, clamped 0..1.

Live caller: the agronomy Night loop builds the next seedbank from persisted state
(`src/farmbench/engine/agronomy.ts:1425-1436`) with `days: 1 / AGRONOMY_TICKS_PER_DAY`
(`AGRONOMY_TICKS_PER_DAY = 4`, `agronomy.ts:438`) and writes it back into the field
record (`agronomy.ts:1515`). `escaped` is true only when a live stand exists and no
recent weed control ran; `coverCrop` is true for `cover_mix`/`alfalfa`.

Important nuance: the live Night call always passes `controlled: false`
(`agronomy.ts:1431`). The `control −0.18` branch of `advanceWeedSeedbank` therefore
has **no live caller**; actual control enters through other writers
(`mechanicalSeedbankAfter` for weed passes, `crop-operations.ts:1678-1698`; spray
effects, `crop-operations.ts:1128-1152`). This is finding WS-02 (Low).

Also, the seedbank/carryover update block is not phase-gated at the call site
(only the erosion debit checks `phase === 'night'`, `agronomy.ts:1472`), so the
"Night writer" claim is doc drift; the per-tick `days` fraction keeps the daily
rate correct. This is finding WS-03 (Low).

A spatial kernel also advances the seedbank layer
(`src/farmbench/engine/spatial/reserved-kernels.ts:160`, written back at
`spatial/grid-tick.ts:867`).

### Evidence matrix

| Item | Value | Evidence |
|---|---|---|
| Public read | `get_field_status.weedRisk` (`observability.ts:598`) | source-verified |
| State field | `FieldState.weedSeedbank` (`field-state.ts:114`) | source-verified |
| Bounds | 0..1 via `assertFieldChemicalState` (`invariants.ts:624-642`) | source-verified |
| Stage map | `weedStageFromSeedbank` (`application-constraints.ts:882-890`) | source-verified |
| Dynamics | `advanceWeedSeedbank` (`soil.ts:1249-1266`) | source-verified |
| Live writer | `agronomy.ts:1425-1436` → writeback `agronomy.ts:1515` | source-verified |
| Control writer | mechanical `crop-operations.ts:1678-1698`; spray `1128-1152` | source-verified |
| Scheduler/Night | weed charge settlement only at Night (`agronomy.ts:2145-2169`) | source-verified |
| Invariant | `assertFieldChemicalState` | source-verified |
