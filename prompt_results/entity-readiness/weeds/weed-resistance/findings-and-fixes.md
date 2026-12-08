# Weed-tool ladder and resistance — findings and fixes

Ranked Critical / High / Medium / Low. No Critical or High findings were established from source.

## WR-01 (Medium) — Resistance is split across disjoint stores that never reconcile

- **Evidence class:** source-verified.
- **Where:** the spray gate reads only `fieldMoaResistance` from work orders
  (`src/farmbench/tools/registry/field-work-resistance.ts:31-34`;
  `src/farmbench/engine/agronomy.ts:617-726`), while a mechanical pass stamps
  `field.weedResistance` via `weedResistanceForOrder`
  (`src/farmbench/engine/crop-operations.ts:178-249`, stamp at `:1641`, `1688`, `1707`).
  Nothing reads `field.weedResistance` for the spray gate, alerts or invariants.
- **Why it matters:** a field can build heavy same-mode hoe/weeder resistance yet
  still pass the spray gate as if resistant-free, and vice versa. Resistance is
  advertised as one concept but implemented as two.
- **Exact fix:** have `fieldMoaResistance` (or `sprayResistanceDecision`) include
  `field.weedResistance.factor` for the matching mode, or move the mechanical stamp
  into the same work-order-derived model; persist one per-mode resistance map.
- **Positive regression:** several same-mode hoe passes raise the value reported by
  `scout_field`/`get_field_status` and eventually trip `RESISTANCE_LIMIT` for a
  subsequent spray.
- **Negative regression:** cleaning the implement and rotating the mode drops the
  gate back under the limit.
- **Re-verified:** `tools/registry/field-work-resistance.ts:31-34` still reads only `fieldMoaResistance(state.workOrders, fieldId)`; `crop-operations.ts:178-249` still writes `field.weedResistance` (stamp patch at `:1641`), and no reader outside `crop-operations.ts` consumes it (grep: only `:191`, `:222-234` inside the same module) (source-verified).

## WR-02 (Medium) — `projectResistanceTrajectory` has no production caller despite the WD-02 note

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/pests.ts:1192-1227`; only self-call at `:1218`.
- **Why it matters:** the published multi-season projection is dead code. The
  prompt's WD-02 "resolved" note is misleading: the *state* reaches settlement via
  `fieldMoaResistance`, but the *projection* does not. A future audit could credit
  a projection as decision support when it has no caller.
- **Exact fix:** either wire `projectResistanceTrajectory` into `get_field_status`
  as an explicitly advisory field (like `projectWeedSeedbank`), or delete it and
  correct the WD-02 note in the prompt/lat docs.
- **Positive regression:** `get_field_status` returns a resistance projection
  marked `advisory: true` and settlement is unchanged when it is removed.
- **Negative regression:** no cash, yield or NAV value depends on the projection.
- **Re-verified:** `engine/pests.ts:1192-1227` is still the only definition; the sole call to `resistanceFactorAfterSpray` at `:1218` is inside its own loop, and a grep over `src/farmbench` finds no other caller (source-verified).

## WR-03 (Medium) — Spatial per-zone resistance ignores the real same-mode streak and tank-mix flag

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/spatial-nutrients-spray-health.ts:861-865`
  (`sameModeStreak: (zone.sprayApplications ?? 0) >= 2 ? 2 : 0`,
  `tankMixConflict: false`).
- **Why it matters:** `sprayApplications` counts all products, not same-mode uses,
  so the streak is wrong in both directions, and the `+0.05` tank-mix selection
  never applies in the zone path. Zone resistance therefore diverges from the
  field-level model.
- **Exact fix:** track per-MOA consecutive streak on the zone (or derive from
  `resistanceByMoa` and the last MOA) and pass the real `tankMixConflict` from the
  application.
- **Positive regression:** two same-mode zone sprays compound more than two
  alternating sprays.
- **Negative regression:** alternating MOAs does not trip the rotation penalty.
- **Re-verified:** `spatial-nutrients-spray-health.ts:861-865` still passes `sameModeStreak: (zone.sprayApplications ?? 0) >= 2 ? 2 : 0` and `tankMixConflict: false`; `sprayApplications` is incremented for every product at `:874`, while the real per-MOA value is tracked at `:880` (source-verified).

## WR-04 (Low) — Mechanical resistance resets at the year boundary

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/crop-operations.ts:201-209`
  (`sameMode` requires `prior.yearIndex === completedClock.yearIndex`;
  otherwise `accrued = 0`).
- **Why it matters:** cross-season persistence is claimed for resistance, but the
  mechanical stamp's accrued factor is dropped each new year.
- **Exact fix:** accrue from the prior stamp regardless of year (apply a documented
  annual decay instead of a hard reset).
- **Positive regression:** a second-season same-mode pass starts above zero.
- **Negative regression:** a documented decay still lets rotation lower the value.
- **Re-verified:** `crop-operations.ts:201-209` still requires `prior.yearIndex === completedClock.yearIndex` for `sameMode`; otherwise `accrued = 0` and `streak = 1` (source-verified). Only the cross-field `uplift` can survive the boundary.

## WR-05 (Low) — Resistance durability depends on unbounded work-order retention

- **Evidence class:** source-verified (dependency); retention behaviour not verified.
- **Where:** `src/farmbench/engine/agronomy.ts:617-726` reads
  `state.workOrders`; no compaction of completed orders was found in the reviewed
  paths.
- **Why it matters:** if completed spray orders are ever pruned or archived,
  `fieldMoaResistance` silently resets to zero, disabling `RESISTANCE_LIMIT`.
- **Exact fix:** materialize the per-mode resistance into a persisted field map
  updated at completion, rather than recomputing from full order history.
- **Positive regression:** resistance survives deletion of old completed orders.
- **Negative regression:** a fresh field with no history still reads zero.
- **Re-verified:** `agronomy.ts:617-726` still recomputes resistance from `state.workOrders` on every call (also `:1653`, `observe-alerts.ts:2148`, `invariants.ts:637`). Whether completed orders are pruned at runtime remains unestablished (needs-runtime for retention; the dependency is source-verified).

---

## Enhancement pass summary

Re-verified against current `src/farmbench` (no runtime probe; setup seed 42, current ruleset, "standard diversified farm", 365 days).

| Finding | Disposition | Note |
|---|---|---|
| WR-01 | Confirmed | three resistance stores; mechanical stamp unread by the spray gate |
| WR-02 | Confirmed | projection still has no production caller |
| WR-03 | Confirmed | zone streak counts all products; tank-mix flag hardcoded false |
| WR-04 | Confirmed | mechanical accrual resets at the year boundary |
| WR-05 | Confirmed (retention needs-runtime) | resistance recomputed from full order history |

Counts: confirmed 5 / corrected 0 / invalidated 0 / new 0. Verdict unchanged: Partially functional.
