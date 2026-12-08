# Findings and fixes — zone-observability farmer

Severity-ranked. Evidence class `source-verified` = proved by reading `file:line`; runtime not re-probed.

## Summary

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 2 (includes NEW-01 from the enhancement pass) |
| Low | 2 |

## F08-1 (Medium, source-verified) — the "standard vs realism" fidelity split no longer exists as a mode

- **File/symbol:** `src/farmbench/engine/realism/zone-observation.ts` (header + `zoneBriefingAlerts`, lines 1-8, 36-52); `src/farmbench/engine/run-config.ts#SPATIAL_DEFAULTS`; doc `lat.md/spatial-realism.md` (lines 3-5).
- **Why:** `lat.md/spatial-realism.md` states "Every run uses one realism mode … There is no standard/realism toggle" and the README rulesets section says "Single mode only … There is no secondary tier and no `--ruleset` flag". The `zoneBriefingAlerts` docstring still says "empty in standard" and the prompt asks to "run both a realism and a standard seed" and confirm "standard observations byte-identical". That comparison cannot be performed as described; the "standard" path is the legacy no-zones/no-cohorts branch (guarded by `zones ?? []`), not a selectable ruleset.
- **Exact fix:** update the prompt/docstring framing to "empty when the field carries no zones / herd detail" and verify the additive guarantee by constructing a zone-less state rather than a `standard` ruleset run; or, if a standard tier is intended, restore a documented flag. No source defect is implied in `zoneBriefingAlerts` itself.
- **Positive regression scenario:** a zone-less state → `zoneBriefingAlerts` returns `[]`; a zoned state → alerts present.
- **Negative regression scenario:** adding the realism module does not change a zone-less observation.
- **Re-verified**: `README.md:13` ("Single mode only ... no `--ruleset` flag"), `lat.md/spatial-realism.md:3-5`, `RulesetId = 'realism_v1'` (`engine/state/advanced-systems-state.ts:15`), `SPATIAL_DEFAULTS` (`engine/run-config.ts:89-93`). Legacy `standard` survives only as a result-provenance schema literal (`runner/results.ts:232-233`) and as the canonical opening id (`engine/state/opening-scenarios.ts:23`), not as a selectable ruleset. Note `lat.md/spatial-realism.md:5` still says `gridTickEnabled` "returns false for `standard`", but the current function only checks for a grid ref and zones (`engine/spatial/grid-tick.ts:328-332`) - stale doc wording, not a mode (source-verified).

## F08-2 (Low, source-verified) — `paginate` silently coerces invalid cursor/limit while `pagingError` rejects them

- **File/symbol:** `src/farmbench/engine/zone-observability.ts#paginate` (lines 39-60) vs `#pagingError` (lines 63-80).
- **Why:** `paginate` maps a non-integer/negative cursor to 0 and a non-positive or oversized limit to `OBS_PAGE_MAX` silently. `pagingError` instead returns `VALIDATION_ERROR` / `BATCH_TOO_LARGE`. Any caller that uses `paginate` without first calling `pagingError` would silently accept a bad request. All current tool callers do call `pagingError` first (registry/grid.ts:147, registry/observe.ts:141, registry/observability.ts:468, 1194, 1417, 1493, 1584), so this is latent.
- **Exact fix:** make `paginate` throw or return an error on invalid input, or document that it is a defensive coercion only and require `pagingError` at every call site (add a lint/architecture check).
- **Positive regression scenario:** `paginate(rows, -1, 0)` → error, matching `pagingError`.
- **Negative regression scenario:** valid `paginate(rows, 5, 25)` unchanged.
- **Re-verified**: `engine/zone-observability.ts:39-60` (clamping) vs `:63-80` (validation); sampled callers `tools/registry/grid.ts:147-150` and `tools/registry/observe.ts:141-150` both validate before paginating (source-verified).

## F08-3 (Low, source-verified) — cursor is a stateless numeric offset with no snapshot token

- **File/symbol:** `src/farmbench/engine/zone-observability.ts#paginate` (lines 49-53).
- **Why:** `nextCursor = safeCursor + sliced.length` is correct for a fixed array, but the array is rebuilt from live state each call. If state advances between two page calls (a phase boundary), rows can be inserted/removed and a cursor walk can duplicate or drop a cell. Within one phase the array is stable.
- **Exact fix:** return an opaque snapshot token (e.g. a hash of the rows) with the page and reject a cursor whose token no longer matches, or page over a frozen snapshot.
- **Positive regression scenario:** page 1 then state changes then page 2 with the old cursor → rejected rather than silently skipping a row.
- **Negative regression scenario:** unchanged state → identical walk.
- **Re-verified**: `engine/zone-observability.ts:49-53`; a cursor past the end returns `rows: []`, `nextCursor: null` with `total` > 0, so "end" and "past end" are indistinguishable to the agent - a minor symptom of the same snapshot-less design (source-verified).

## What works (not findings)

- `OBS_PAGE_MAX = 25` caps page size (zone-observability.ts:16); `paginate` clamps to it.
- `nextCursor` is null exactly at the end (no off-by-one): `safeCursor + sliced.length < rows.length`.
- `pagingError` rejects non-integer/negative cursor, non-positive limit, and `limit > OBS_PAGE_MAX` (`BATCH_TOO_LARGE`).
- `buildZoneAlerts` attaches `causeChain`, `severity` and validated `enablingTool` (zone-observability.ts:544-714, 522-533).
- `zoneBriefingAlerts` preserves id, message + cause, and maps critical→high, warn→medium, info→low (zone-observation.ts:36-52).
- `buildZoneAlerts` is empty with no zones, no zone-progress work orders and no cohorts.
- `zoneGrowingLines` apportions the field total exactly (`distributeCents` largest remainder, zone-observability.ts:82-117, 137-247).

## New findings (enhancement pass)

### NEW-01 (Medium, source-verified) - `WITHDRAWAL_ACTIVE` never clears after the withdrawal period lapses

- **File/symbol:** `src/farmbench/engine/zone-observability.ts#buildZoneAlerts` (`:669-694`); authoritative gate `src/farmbench/engine/livestock-cohorts.ts#checkAnimalSaleAllowed` (`:736-747`); state `src/farmbench/engine/state/realism-contracts.ts:119-120`.
- **Why:** The alert marks an animal blocked whenever `withdrawalUntilDay !== undefined` (or `healthStatus` is treated/infected), with no comparison against the current date. Nothing ever clears `withdrawalUntilDay`/`withdrawalUntilYearIndex` after a treatment (grep finds only the two treatment writers and reads), so one per-head treatment leaves a **critical** `WITHDRAWAL_ACTIVE` alert for the rest of the run - even though the sale gate correctly allows the sale once `currentTick >= withdrawalUntil*`. `criticalWakeAlerts` treats any `WITHDRAWAL_ACTIVE` as wake-worthy (`realism/zone-observation.ts:62-68`), so multi-day sleeps also wake early forever after one treatment.
- **Exact fix:** Derive the blocked set from the same authority as the sale gate: call `checkAnimalSaleAllowed(animal, state.clock.ticks)` (or replicate its year-aware tick comparison) instead of testing field presence; for the herd-level fallback, compare the treatment's withdrawal expiry to the clock. Optionally clear the withdrawal fields in the tick once expired.
- **Positive regression scenario:** treat one animal for 3 days; on day 4 the zone alert is gone and a multi-day sleep is not woken by it, while the sale gate and the alert agree.
- **Negative regression scenario:** during the withdrawal window the alert is still critical and still names `get_herd_status`.

## Enhancement pass summary

| Finding | Original | Disposition |
| --- | --- | --- |
| F08-1 | Medium | Confirmed (single ruleset; legacy `standard` is schema/opening naming only) |
| F08-2 | Low | Confirmed (latent; sampled callers validate first) |
| F08-3 | Low | Confirmed (also makes end vs past-end indistinguishable) |
| NEW-01 | - | New, Medium (withdrawal alert ignores expiry) |

Counts: 3 confirmed / 0 corrected / 0 invalidated / 1 new. Runtime not re-probed (source audit only; no dispatcher probe authorized).
