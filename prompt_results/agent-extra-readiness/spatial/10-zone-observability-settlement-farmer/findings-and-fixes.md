# Findings and fixes (10 — Zone observability & settlement farmer)

Severity counts: **2 high, 2 medium, 3 low**. Source-only audit; runtime not re-probed.

---

## HIGH-1 — A zone can be marked complete and emit `ZONE_COMPLETE` without being settled

**Evidence.**
- `src/farmbench/engine/scheduler/index.ts:1137-1167`: for each newly completed zone the loop calls `applyZoneCompletion` and then `applyZoneDECommit`; the commit bit is set regardless of the D/E outcome (`committed = commitZone(committed, zoneId)`).
- `src/farmbench/engine/scheduler/zone-commit.ts:85-95` always emits `ZONE_COMPLETE` for a committed zone.
- `src/farmbench/engine/crop-zone-commit.ts:1004-1012` (harvest) returns state unchanged when the zone is not mature or PHI-blocked; the plant guard at `crop-zone-commit.ts:793-801` returns early for an existing stand.
- `src/farmbench/tools/registry-work-order-harvest.ts:723-725` books `scope.zoneIds` when no zone is harvestable; `registry-work-order-planting.ts:1913` does the same for planting.

**Impact.** "Each planted zone settles exactly once" is false in the committed-but-skipped direction, and there is no durable record. The agent sees `ZONE_COMPLETE` and an order that finishes.

**Fix.**
- Make `applyZoneDECommit` return a result `{ state, settled: boolean, skip?: { code, detail } }`; only call `commitZone`/emit `ZONE_COMPLETE` when `settled`, or emit a `ZONE_SETTLEMENT_SKIPPED` event and persist it in `state.notices`.
- Do not book zones that failed the plan when **all** zones fail; return the plan's skip lines as a refusal instead of booking everything.

---

## HIGH-2 — Mixed-field skip notice is ephemeral and can be lost

**Evidence.**
- `src/farmbench/engine/zone-fanout.ts:155-169` builds the message with head-lined skips.
- It is attached only to the tool response payload: `src/farmbench/tools/registry-work-order-planting.ts:2185-2189` and `2237`; `src/farmbench/tools/registry-work-order-harvest.ts:944-948` and `969`.
- It is never appended to `state.notices`, and `MIXED_FIELD_USE_ZONE_TOOL` is not in `NOTICE_TOOL_BY_CODE` (`src/farmbench/engine/observe-alerts.ts:3800-3912`).

**Impact.** A later observation or briefing cannot reconstruct which zones a whole-field order skipped. If the agent's context is compacted, the skips are gone.

**Fix.**
- Append a `NoticeState` for the booked order (ids like `NOTICE-MIXED-FIELD-<orderId>`), register the code with an enabling tool (`get_zone_detail`), and include it in the observation notice pipeline.
- Alternatively persist `zoneResults` on the work order so `get_work_order_status` can replay the skip lines.

---

## MEDIUM-1 — Plant settlement rethrows validation failures as a fatal error

**Evidence.** `src/farmbench/engine/crop-zone-commit.ts:900-978`: `plantZone`/`replantZone` run inside `try`, and any thrown error becomes `throw new Error('zone commit failed for order ... (plant)')`. `plantZone` throws on `validateZonePlant` errors (`src/farmbench/engine/crop-zones.ts:484-489`), which can appear after booking (planting window, soil temperature, rotation).

**Impact.** A race between booking and completion aborts the phase tick rather than skipping the zone, breaking the "never refused, fan out per zone" contract.

**Fix.** Catch known `ToolInputError`/validation codes and convert them to a skip result with a durable notice; reserve the fatal throw for truly unexpected errors.

---

## MEDIUM-2 — Per-zone observation omits crop identity, readiness and PHI

**Evidence.** `src/farmbench/engine/observe.ts:3718-3737` projects only `id`, `acres`, `standStage`, `gddAccrued`, `gddTarget`, `status`.

**Impact.** The agent cannot verify exactly-once harvest or plan per-zone orders from observation; it must call `get_zone_detail` per field, and nothing in the observation flags a committed-but-unharvested zone.

**Fix.** Add `cropId`, `standStatus`, `harvestReady`, `phiUntilDay`, and a `committed`/`settled` marker per zone to the observation projection (bounded fields), or surface a per-field `zoneSummary`.

---

## LOW-1 — `planPlantFanout` validates with `fieldId: 'fanout'`

**Evidence.** `src/farmbench/engine/zone-fanout.ts:234-235`.

**Fix.** Pass the real field id (add it to `PlantFanoutInput`) so validation details are actionable.

---

## LOW-2 — Commit loop re-commits after `applyZoneCompletion`

**Evidence.** `src/farmbench/engine/scheduler/index.ts:1137-1155`: `applyZoneCompletion` already returns `order: commitZone(order, zoneId)`, but the caller ignores it and calls `commitZone(committed, zoneId)` again.

**Fix.** Use `result.order` and drop the duplicate commit.

---

## LOW-3 — Unknown field still consumes a zone commit

**Evidence.** `src/farmbench/engine/scheduler/zone-commit.ts:62-65` and `105-109`: an unknown field returns state unchanged, but the caller still receives `committed: true` and `commitZone` runs.

**Fix.** Return `committed: false` with a `FIELD_NOT_FOUND` reason so the caller can surface it.
