# Stage 2 — Dynamics and live callers

**Question.** Does `advanceWeedSeedbank` (growth `(escaped ? 0.06 : 0.01) × days`, control `−0.18`, cover `−0.05 × days`, clamped 0..1) have a live caller in `agronomy.ts` and change persisted soil state?

**Gate verdict: Partial** (source-verified). The formula and live caller are real and the persisted field state changes every tick. Two source-verified defects make the dynamics wrong at the margins: cover crops do not stop the escaped-growth term (WD-02) and recent chemical control does not stop it either (WD-03).

## Evidence matrix

| Gate | Evidence | Source | Evidence class |
| --- | --- | --- | --- |
| Formula matches the documented mechanics | `advanceWeedSeedbank`: `growth = (escaped ? 0.06 : 0.01) * days`; `control = controlled ? 0.18 : 0`; `cover = coverCrop ? 0.05 * days : 0`; returns `clamp01(current + growth − control − cover)`. `days` defaults to 1; the live tick passes `days = 1/4`. | `src/farmbench/engine/soil.ts:1263–1285`; `src/farmbench/engine/agronomy.ts:1513–1522` | source-verified |
| Live caller in `agronomy.ts` | Night agronomy calls it every tick with `current = field.weedSeedbank ?? DEFAULT_WEED_SEEDBANK`, `escaped`, `controlled: false`, `coverCrop`, `days = 1/4` (`AGRONOMY_TICKS_PER_DAY = 4`). | `src/farmbench/engine/agronomy.ts:1505–1526` | source-verified |
| Result is persisted | `weedSeedbank` written back into the field object that is spread into the next state (`...field, weedSeedbank`). | `src/farmbench/engine/agronomy.ts:1606` | source-verified |
| Bounds | Clamped 0..1 inside the kernel and re-checked by the tick invariant. | `src/farmbench/engine/soil.ts:1263`; `src/farmbench/engine/state/invariants.ts:750–790` | source-verified |
| `escaped` derivation | `escaped = cropStand !== undefined && !weedControl && cropStand.stage !== 'failed'`. `weedControl = weededRecently(state.workOrders, field.id, completedClock)` counts only completed `operation === 'weed'` orders within 21 days. | `src/farmbench/engine/agronomy.ts:455–478, 1505–1512` | source-verified |
| Cover term | `coverCrop = cropId === 'cover_mix' \|\| cropId === 'alfalfa'`; adds `−0.05 × days` (`−0.0125`/tick) on top of growth. | `src/farmbench/engine/agronomy.ts:1517–1522`; `src/farmbench/engine/soil.ts:1263` | source-verified |
| Adjacent spatial kernel | A separate opt-in `advanceReservedCell` path applies a caller-supplied seedbank growth/control (`RESERVED_SEEDBANK_GROWTH_PER_TICK`) when `enableReservedKernels` is on; not the authoritative field scalar. | `src/farmbench/engine/spatial/reserved-kernels.ts:114–160`; `src/farmbench/engine/spatial/grid-tick.ts:1183–1200` | source-verified |
| Other live writers | Planting adds `+0.05` when `tenderCleanoutVerified` is false; tillage multiplies by the tillage weed factor; cover termination multiplies by `0.85`; whole-field herbicide uses `applySprayWorkOrder`'s seedbank branch. | `src/farmbench/engine/crop-completion.ts:1235–1251`; `src/farmbench/engine/crop-operations.ts:1566, 2029, 2068, 1236–1258` | source-verified |

## Trace

| Layer | Trace | Symbol / file | Evidence class |
| --- | --- | --- | --- |
| Public tool / action | No direct seedbank tool. Indirectly `start_work_order` (`operation: 'weed'`), `spray_field`, `scout_field`, `get_field_status`. | `src/farmbench/tools/registry/field-work.ts`; `src/farmbench/tools/registry-work-orders.ts` | source-verified |
| Registration / availability | Handled by the containing tools; no seedbank-specific registration. | `src/farmbench/tools/registry.ts` | source-verified |
| Handler | Agronomy runs inside the tick, not in a handler. | `src/farmbench/engine/agronomy.ts` | source-verified |
| Engine mutation | `advanceWeedSeedbank` on every tick for fields with a stand. | `src/farmbench/engine/soil.ts:1263`; `src/farmbench/engine/agronomy.ts:1513` | source-verified |
| Scheduler / Night caller | Night agronomy phase (after day's work-order completion). | `src/farmbench/engine/agronomy.ts:1505–1526` | source-verified |
| Persisted state / invariants | Persisted field scalar, clamped 0..1, validated per tick. | `src/farmbench/engine/agronomy.ts:1606`; `src/farmbench/engine/tick.ts:84–125` | source-verified |
| Observation / alert | Next tick's `get_field_status`/observation reads the new value. | `src/farmbench/tools/registry/observability.ts:441` | source-verified |
| Ledger / NAV settlement | None (seedbank changes no cash); it feeds `soilMemoryYieldFactor`'s `1 − 0.15·seedbank` yield term. | `src/farmbench/engine/yield.ts:384–393`; `src/farmbench/engine/agronomy.ts:1869` | source-verified |

## Defects (details in [findings-and-fixes.md](findings-and-fixes.md))

- **WD-02 (Medium)** — cover crops: `escaped` ignores `coverCrop`, so a cover stand gets `+0.06 − 0.05 = +0.01/day` (net growth). Source arithmetic: over one day the kernel gives `0.06 − 0.05 = 0.01`, never a decline. Cover therefore does not suppress.
- **WD-03 (Medium)** — chemical control: `weedControl` is `weededRecently` (mechanical only), so after a successful herbicide pass the daily escape growth resumes immediately. The spray does not satisfy the escape gate for its freshness window.

## Notes

- The formula and live caller asked about in the prompt are correctly present. The defects are in the `escaped` predicate inputs, not in the kernel arithmetic.
- Runtime behavior was not probed (no authorized fixed-seed dispatcher run); the +0.01/day figure is source-derived arithmetic proving the sign of the change, not a runtime observation.
