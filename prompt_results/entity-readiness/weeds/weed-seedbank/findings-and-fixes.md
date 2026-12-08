# Weed seedbank — findings and fixes

Ranked Critical / High / Medium / Low. No Critical or High findings were established from source.

## WS-01 (Medium) — Herbicide rung of the weed ladder is unreachable from a `weed` work order

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/application-constraints.ts:997-1022`
  (`weedToolForOrder` returns only `'weeder' | 'hoe'`);
  `src/farmbench/tools/registry-work-orders.ts:1003-1053` (only hoe/weeder attachments resolve);
  `src/farmbench/engine/crop-operations.ts:1613-1616`.
- **Why it matters:** `weedToolDecision` supports a herbicide rung
  (`application-constraints.ts:916-921`) and the economics publish it
  (`:1620-1630`), but the `weed` operation can never select it. Large-weed control
  therefore depends on the separate `spray_field` flow, so the "cheapest effective
  tool" ladder is only two rungs for mechanical orders.
- **Exact fix:** in `weedToolForOrder`, resolve a herbicide attachment/equipment id
  and return `'herbicide'`, widening the return type to `WeedTool`; in
  `registry-work-orders.ts` accept a herbicide implement for `operation === 'weed'`
  (or explicitly document that chemistry is only via `spray_field` and have
  `weedToolDecision` return an `enablingTool: 'spray_field'` code for the large
  stage under a mechanical order).
- **Positive regression:** a large-seedbank field with an owned herbicide attachment
  can book and complete a `weed` order whose charge equals
  `WEED_TOOL_ECONOMICS.herbicide.costCentsPerAcre * acres`.
- **Negative regression:** a large-seedbank field with no chemical implement is
  refused with a specific code naming `spray_field`, and the seedbank is unchanged.
- **Re-verified:** `application-constraints.ts:997-1022` still returns only `'weeder' | 'hoe'`; `registry-work-orders.ts:1003-1053` resolves only hoe/weeder attachments (`resolvedWeedTool` typed `'hoe' | 'weeder'`); `crop-operations.ts:1613` widens the local type to include `'herbicide'` but can never receive it; `weedToolDecision` still supports the herbicide rung (`:916-921`) and `WEED_TOOL_ECONOMICS` still prices it (`:1620-1630`) (source-verified).

## WS-02 (Low) — `advanceWeedSeedbank` control branch has no live caller

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/agronomy.ts:1431` always passes `controlled: false`;
  `src/farmbench/engine/soil.ts:1263`.
- **Why it matters:** the documented control term (−0.18) is not exercised by the
  live loop; control is applied by separate writers
  (`crop-operations.ts:1678-1698`, `1128-1152`). A reader could wrongly treat the
  Night helper as the control path.
- **Exact fix:** either pass `controlled: weededRecently(...)` at
  `agronomy.ts:1431` (already computed at `:1417`) or add a doc comment on
  `advanceWeedSeedbank` stating control is applied by pass/spray writers.
- **Positive regression:** a field weeded this tick shows the −0.18 term in the
  Night delta.
- **Negative regression:** an unweeded field shows only growth + cover terms.
- **Re-verified:** `agronomy.ts:1425-1436` still passes `controlled: false` even though `weedControl` is computed at `:1417`; `soil.ts:1263` still applies `control = controlled ? 0.18 : 0`; control enters via `crop-operations.ts:1678-1698` (mechanical) and `:1128-1152` (spray) (source-verified).
- **Improved fix:** if `controlled` is wired to `weededRecently`, do not pass it naively at the per-tick call: `control` is a flat 0.18 per call and is **not** scaled by `days` (unlike `growth`/`cover`), so four ticks/day would subtract up to 0.72/day. Either scale the control term by `days` in `advanceWeedSeedbank` (matching the projection's one-call-per-event semantics) or call the control branch once per day. Regression: one day of weeded ticks reduces the seedbank by exactly 0.18, not 4 × 0.18.

## WS-03 (Low) — Seedbank/carryover dynamics run every tick, not only Night

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/agronomy.ts:1425-1441` and writeback `:1515-1516`
  have no phase guard (contrast the erosion debit at `:1472`).
- **Why it matters:** the prompt/notes describe a "Night writer". The rate is kept
  correct by `days: 1/AGRONOMY_TICKS_PER_DAY`, but the phase claim is inaccurate and
  any phase-specific assertion in a test would be wrong.
- **Exact fix:** wrap the update in `context.completedClock.phase === 'night'` (with
  `days` adjusted to 1) or correct the documentation.
- **Positive regression:** after one full day the seedbank delta equals the
  daily law regardless of tick count.
- **Negative regression:** mid-day ticks do not double-count a day.
- **Re-verified:** `agronomy.ts:1425-1441` has no phase guard (the erosion debit at `:1472` does); writeback at `:1515-1516`; `days: 1 / AGRONOMY_TICKS_PER_DAY` keeps the daily rate correct (source-verified).

## WS-04 (Low) — Stale premise: `projectWeedSeedbank` "has no production caller"

- **Evidence class:** source-verified.
- **Where:** callers at `src/farmbench/tools/registry/observability.ts:446` and
  `src/farmbench/engine/observe-alerts.ts:2128`.
- **Why it matters:** both are advisory-only, so the settlement boundary is correct,
  but the "no production caller" statement in the prompt is wrong and could mislead
  a future audit into deleting a live status reader.
- **Exact fix:** document `projectWeedSeedbank` as an advisory status/alert reader
  (never a settlement input) in `lat.md/crops.md` and the prompt text.
- **Positive regression:** `get_field_status` still returns a three-season projection
  with `advisory: true`.
- **Negative regression:** removing every projection caller must not change cash,
  yield or NAV.
- **Re-verified:** `projectWeedSeedbank` (`soil.ts:1273-1321`) has production readers at `observability.ts:446` (inside `weedRiskView`) and `observe-alerts.ts:2128` (the alert data is `basis: 'advisory-projection'`, `settlementInput: false`, `:2101-2105`) (source-verified).

---

## Enhancement pass summary

Re-verified against current `src/farmbench` (no runtime probe; setup seed 42, current ruleset, "standard diversified farm", 365 days).

| Finding | Disposition | Note |
|---|---|---|
| WS-01 | Confirmed | herbicide rung unreachable from a `weed` order |
| WS-02 | Confirmed | `controlled: false` in the live loop; fix improved (control is not `days`-scaled) |
| WS-03 | Confirmed | dynamics not phase-gated |
| WS-04 | Confirmed | projection has two advisory production readers |

Counts: confirmed 4 / corrected 0 / invalidated 0 / new 0. Verdict unchanged: Partially functional.
