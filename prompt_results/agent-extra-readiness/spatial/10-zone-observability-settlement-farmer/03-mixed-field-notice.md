# Stage 3 — Mixed-field notice

Question: drive `mixedFieldNotice`; does a mixed-field operation surface any skipped zone as a
visible notice?

## What works (source-verified)

- `src/farmbench/engine/zone-fanout.ts#mixedFieldNotice` (`:148-162`) returns
  `{code:'MIXED_FIELD_USE_ZONE_TOOL', message}` and head-lines every skipped zone with its code:
  `skipped Z-02(ZONE_NOT_MATURE); harvest fanned out per zone on heterogeneous field F-1`.
  Skips are derived from the same `ZoneOutcomeLine[]` the planners produce (`:153-157`).
- Live callers (all three work-order tools):
  - `src/farmbench/tools/registry-work-order-planting.ts:2236` → `data.notices` at `:2279`;
  - `src/farmbench/tools/registry-work-order-harvest.ts:946` → `data.notices` at `:964`;
  - `src/farmbench/tools/registry-work-orders.ts:336` (terminate) → `data.notices` at `:343`,
    plus `:1935` and `:2334` (other whole-field verbs).
  The notice is emitted only for whole-field scope on a heterogeneous field or partial pass
  (`hetero`/`heteroNow` guards), and `zoneResults` accompanies it (planting `:2278`, harvest
  `:954`, work-orders `:342`). A zoned-scope blocked zone instead returns a direct `code` result
  (planting `:1954-1961`, harvest `:706-713`), so it is also non-silent at call time.
- `OBS_ERRORS.mixedFieldUseZoneTool` is published in `src/farmbench/engine/zone-observability.ts:27`
  and the guide text explains the contract to agents
  (`src/farmbench/tools/registry/observability.ts:2102`).

## What is broken / missing (Medium, finding F1 — the observability finding)

- The notice is **ephemeral tool-result data**, not persisted state. `data.notices` is returned to
  the caller only; the handlers never append to `state.notices`. Public reads source notices from
  `state.notices`: `src/farmbench/tools/registry/observe.ts:492` (`get_notices`) and `:1488`
  (`recentNotices` in observation), and `observe.ts#buildObservation` merges `state.notices`.
  Live chain: `mixedFieldNotice` → `registry-work-order-planting.ts:2236/2279` (or harvest
  `:946/964`) → **stops at the tool result**; no path to `state.notices` → `get_notices`/
  `get_observation`. A skipped zone therefore surfaces once, in the moment, and vanishes from
  every later observation. The agent can plant a mixed field, get a skip notice, sleep a day, and
  the skip is no longer discoverable.
- The notice carries no stable event id and no `enablingTool` hint, so it is not even a
  dedup-able persisted record candidate today (`state.notices` entries require stable ids per
  `lat.md/invariants.md#Invariants` notice-dedup rules).

## How to fix

- In each whole-field work-order handler, append the `mixedFieldNotice` to state with a stable id
  (e.g. `NOTICE-<year>-<day>-MIXED-<fieldId>-<orderId>`), via the same `applyEffects`/notice writer
  used elsewhere, so `get_notices` and `get_observation` retain it. Include the per-zone
  `zoneResults` (with codes) in the persisted record, not just the message.
- Attach `enablingTool: 'get_zone_detail'` (or a zone-scoped verb) so a text-only agent can follow
  the skip; normalize via `noticeEnablingTool` (`lat.md/tools.md`).
- Add a fixed-seed probe: whole-field harvest on a 2-zone field with one immature zone → assert
  the skip code appears in `state.notices`/`get_observation` after `end_phase`, not only in the
  invocation result.

## Evidence

- File/symbol pairs with live-caller chains above (source-verified). Runtime skip behavior not
  re-probed per operator instruction.

## Resolved since prior audit

- Prior F2 confirmed still present in current source (same three call sites, `:2279/:964/:343`).
