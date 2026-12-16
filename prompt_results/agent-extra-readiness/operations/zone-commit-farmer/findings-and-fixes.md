# Findings and fixes — zone commit

Verdict **READY-WITH-GAPS**: exactly-once composition holds (commit bit + proportional factor),
but incomplete-zone refusals are harness faults and the live caller double-commits.

## F1 [Medium] Incomplete-zone commit escapes as `HARNESS_ERROR`

- **Where:** `src/farmbench/engine/scheduler/zone-commit.ts#applyZoneCompletion` throws `TypeError` (zone-commit.ts:62-64); `src/farmbench/engine/scheduler/work-orders.ts#commitZone` throws `TypeError` (:1379). `src/farmbench/tools/tool-codes.ts#classifyToolError` maps non-`FarmBenchError` to `HARNESS_ERROR` (`harness: true`, tool-codes.ts:912-928), applied at `src/farmbench/runner/dispatcher.ts:1558`.
- **Why:** an agent-visible refusal becomes a harness fault, corrupting failure attribution exactly as the prompt suspects.
- **Fix:** throw `FarmBenchError('VALIDATION_ERROR', ...)` with `{ zoneId, progressPct }` in both guards.
- **Evidence:** source-verified; committed-artifact (prompt seam note).

## F2 [Low] Live path commits each zone twice

- **Where:** `applyZoneCompletion` returns `order: commitZone(order, zoneId)` (zone-commit.ts:88-92) and `scheduler/index.ts:1163` calls `commitZone(committed, zoneId)` again.
- **Why:** idempotent today, but a future side effect in `commitZone` would double-apply.
- **Fix:** assign `committed = result.order`.
- **Evidence:** source-verified.

## F3 [Low] `zoneFactor` has no external caller

- **Where:** `zone-commit.ts#zoneFactor` (:38); grep shows only internal calls in the same module.
- **Why:** a published helper with no live caller is a defect per the audit rules.
- **Fix:** un-export it, or consume it from a zone-commit preview in the observation/tool layer.
- **Evidence:** source-verified.

## F4 [Low] Coarse rollup invalidation

- **Where:** `spatial/parallel/rollup-cache.ts#notifyZoneCommits` called with a count from `scheduler/index.ts:1192`.
- **Why:** every world-scoped cache is dropped instead of only the committed field/zone scopes; correct but wasteful.
- **Fix:** pass the committed zone ids/field id and invalidate selectively.
- **Evidence:** source-verified.

## Verified working

- **source-verified** a repeated commit returns unchanged state and a `null` event (zone-commit.ts:64-67; work-orders.ts:1374-1388).
- **source-verified** per-zone factors compose to the legacy multiplier, including headland normalization (zone-commit.ts:100-110).
- **source-verified** integral ops (stone, bale) and lime incorporation fire only on the final zone.
- **committed-artifact** `tests/unit/engine/work-orders-zones.test.ts:158-175,266-299` covers idempotency and composition.
