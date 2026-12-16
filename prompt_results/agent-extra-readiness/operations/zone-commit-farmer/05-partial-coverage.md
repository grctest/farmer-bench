# Stage 5 — Partial coverage

Question: is a zone commit refused until its coverage is fully applied?

## What works

- **source-verified** `applyZoneCompletion` throws when
  `!isZoneComplete(order, zoneId)` (zone-commit.ts:62-64), and
  `isZoneComplete` is `zoneProgressOf(order, zoneId) >= 100` (work-orders.ts:1346-1348).
- **source-verified** the live scheduler only calls it for `newlyCompletedZones`, which by
  construction crossed 100% between the two snapshots (work-orders.ts:1357-1367), so the live
  path cannot commit a partial zone.

## Gaps

- **Confirmed suspected seam:** the refusal is `throw new TypeError(...)`, which
  `tools/tool-codes.ts#classifyToolError` maps to `HARNESS_ERROR` with `harness: true`
  (tool-codes.ts:912-928) at the tool boundary (`runner/dispatcher.ts:1558`). An agent that
  drives the zone tool into an incomplete commit is blamed as a harness fault, not given a
  domain refusal.
- `work-orders.ts#commitZone` (:1379) has the same `TypeError` for an incomplete zone.

## Fix

- Throw `FarmBenchError('VALIDATION_ERROR', 'cannot commit incomplete zone ...')` in both places, including the zone progress in the payload.

## Evidence

source-verified (throw sites + classifier); committed-artifact (prompt seam note).
