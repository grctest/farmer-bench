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
