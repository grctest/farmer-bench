# Findings and fixes — zone-observability farmer

Severity-ranked. Evidence class `source-verified` = proved by reading `file:line`; runtime not re-probed.

## Summary

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 1 |
| Low | 2 |

## F08-1 (Medium, source-verified) — the "standard vs realism" fidelity split no longer exists as a mode

- **File/symbol:** `src/farmbench/engine/realism/zone-observation.ts` (header + `zoneBriefingAlerts`, lines 1-8, 36-52); `src/farmbench/engine/run-config.ts#SPATIAL_DEFAULTS`; doc `lat.md/spatial-realism.md` (lines 3-5).
- **Why:** `lat.md/spatial-realism.md` states "Every run uses one realism mode … There is no standard/realism toggle" and the README rulesets section says "Single mode only … There is no secondary tier and no `--ruleset` flag". The `zoneBriefingAlerts` docstring still says "empty in standard" and the prompt asks to "run both a realism and a standard seed" and confirm "standard observations byte-identical". That comparison cannot be performed as described; the "standard" path is the legacy no-zones/no-cohorts branch (guarded by `zones ?? []`), not a selectable ruleset.
- **Exact fix:** update the prompt/docstring framing to "empty when the field carries no zones / herd detail" and verify the additive guarantee by constructing a zone-less state rather than a `standard` ruleset run; or, if a standard tier is intended, restore a documented flag. No source defect is implied in `zoneBriefingAlerts` itself.
- **Positive regression scenario:** a zone-less state → `zoneBriefingAlerts` returns `[]`; a zoned state → alerts present.
- **Negative regression scenario:** adding the realism module does not change a zone-less observation.

## F08-2 (Low, source-verified) — `paginate` silently coerces invalid cursor/limit while `pagingError` rejects them

- **File/symbol:** `src/farmbench/engine/zone-observability.ts#paginate` (lines 39-60) vs `#pagingError` (lines 63-80).
- **Why:** `paginate` maps a non-integer/negative cursor to 0 and a non-positive or oversized limit to `OBS_PAGE_MAX` silently. `pagingError` instead returns `VALIDATION_ERROR` / `BATCH_TOO_LARGE`. Any caller that uses `paginate` without first calling `pagingError` would silently accept a bad request. All current tool callers do call `pagingError` first (registry/grid.ts:147, registry/observe.ts:141, registry/observability.ts:468, 1194, 1417, 1493, 1584), so this is latent.
- **Exact fix:** make `paginate` throw or return an error on invalid input, or document that it is a defensive coercion only and require `pagingError` at every call site (add a lint/architecture check).
- **Positive regression scenario:** `paginate(rows, -1, 0)` → error, matching `pagingError`.
- **Negative regression scenario:** valid `paginate(rows, 5, 25)` unchanged.

## F08-3 (Low, source-verified) — cursor is a stateless numeric offset with no snapshot token

- **File/symbol:** `src/farmbench/engine/zone-observability.ts#paginate` (lines 49-53).
- **Why:** `nextCursor = safeCursor + sliced.length` is correct for a fixed array, but the array is rebuilt from live state each call. If state advances between two page calls (a phase boundary), rows can be inserted/removed and a cursor walk can duplicate or drop a cell. Within one phase the array is stable.
- **Exact fix:** return an opaque snapshot token (e.g. a hash of the rows) with the page and reject a cursor whose token no longer matches, or page over a frozen snapshot.
- **Positive regression scenario:** page 1 then state changes then page 2 with the old cursor → rejected rather than silently skipping a row.
- **Negative regression scenario:** unchanged state → identical walk.

## What works (not findings)

- `OBS_PAGE_MAX = 25` caps page size (zone-observability.ts:16); `paginate` clamps to it.
- `nextCursor` is null exactly at the end (no off-by-one): `safeCursor + sliced.length < rows.length`.
- `pagingError` rejects non-integer/negative cursor, non-positive limit, and `limit > OBS_PAGE_MAX` (`BATCH_TOO_LARGE`).
- `buildZoneAlerts` attaches `causeChain`, `severity` and validated `enablingTool` (zone-observability.ts:544-714, 522-533).
- `zoneBriefingAlerts` preserves id, message + cause, and maps critical→high, warn→medium, info→low (zone-observation.ts:36-52).
- `buildZoneAlerts` is empty with no zones, no zone-progress work orders and no cohorts.
- `zoneGrowingLines` apportions the field total exactly (`distributeCents` largest remainder, zone-observability.ts:82-117, 137-247).
