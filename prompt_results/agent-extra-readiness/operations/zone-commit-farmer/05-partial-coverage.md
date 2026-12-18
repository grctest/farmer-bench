# Stage 5 — Partial coverage

Question: is a zone commit refused until its coverage is fully applied?

## Verdict

**Works.** A commit is gated on `zoneProgress >= 100`, which `advanceWorkOrder` only reaches after
the zone's acres are fully worked. The refusal is a defensive `TypeError` that is unreachable from
any public tool, so it cannot misclassify an agent action as a harness fault on the live path.

## What works (source-verified)

- `zone-commit.ts#applyZoneCompletion` opens with
  `if (!isZoneComplete(order, zoneId)) throw new TypeError(...)` (`:63–65`).
- `work-orders.ts#isZoneComplete` (`:1352–1354`) is `zoneProgressOf(order, zoneId) >= 100`;
  `zoneProgressOf` (`:1347–1349`) reads `order.zoneProgress[zoneId] ?? 0`.
- `advanceWorkOrder` only advances a zone's progress by the acres actually worked:
  `fill = min(zoneRemaining, remainingAcres)` and
  `zoneProgress[zone.id] = min(100, prev + (fill / zone.acres) * 100)` (`:1199–1211`). The
  completion snap to 100 (`:1216–1223`) fires only when `doneAcres` reaches `order.acres` or every
  zone is at 100. So `zoneProgress === 100` implies full zone coverage; a partially applied zone
  cannot reach the commit gate.
- Live caller only offers fully completed zones: `scheduler/index.ts:1140` uses
  `newlyCompletedZones(order, advanced)` (`:1363–1373`), which filters on the `<100 → >=100`
  transition. Therefore the `TypeError` guard in `applyZoneCompletion` never fires on a live tick.
- `isOrderCoverageComplete` (`:1357–1360`) gates terminal order completion on
  `doneAcres >= order.acres - 1e-9`, and `assertCoverageInvariants` (`:1455–`) keeps `doneRuns`
  sorted/non-overlapping. Masks are RLE up to `WORK_ORDER_MASK_RUN_CAP = 512` (`:899`) with a
  permille-band fallback (`:1283–1288, 1305`), so coverage truth is never silently partial.

## Gap (finding F1, re-rated Low)

- Both guards throw `TypeError`: `zone-commit.ts:63–65` and `work-orders.ts#commitZone:1384–1386`.
  `tools/tool-codes.ts#classifyToolError` (`:1017–1030`) maps an escaping `TypeError` to
  `HARNESS_ERROR` (`harness: true`) — but that mapping applies to **tool handlers**, and a grep of
  `src/farmbench/tools/**` shows **no tool calls `commitZone`, `applyZoneCompletion` or
  `isZoneComplete`**. The only callers are engine-internal (`scheduler/index.ts:1147, 1154`), and
  the live path never supplies an incomplete zone. So the prior audit's claim that an agent drives
  a "zone tool" into a harness fault is not supported by this checkout; the guard is defensive
  hardening only, and the correct severity is Low, not Medium.

## Fix

- Defensive hardening: throw `FarmBenchError('VALIDATION_ERROR', 'cannot commit incomplete zone')`
  with `{ zoneId, progressPct }` in both guards, so any future direct/tool caller receives a domain
  refusal instead of a harness fault. No behavior change on the current live path.
- Add a boundary test asserting the refusal code if a tool caller is ever introduced.

## Design-doc anchors

- `lat.md/scheduler.md#Coverage and zones` lines 29–33 and
  `#Coverage encoding and zone commits` lines 37–41.
- `lat.md/invariants.md#Invariant hub` (line 15): work-order effects are invariant-checked.
