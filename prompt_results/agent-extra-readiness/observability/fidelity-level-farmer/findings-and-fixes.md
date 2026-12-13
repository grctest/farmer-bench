# Findings and fixes - fidelity-level farmer

Evidence class for every finding: **source-verified** (file/symbol plus live
caller chain). No dispatcher probe was run in this batch, so no finding claims
an observed runtime result.

---

## FL-01 - Medium - Missing projection removes records but keeps totals, cursors and derived counts

- Location: `src/farmbench/runner/observability.ts#applyAgentObservability`
  (`:388-468`; `MISSING_RECORD_KEYS` `:292-315`; note `:457-461`).
- Live caller chain: dispatcher `observationWithSessionContext`
  (`src/farmbench/runner/dispatcher-transcript.ts:66-80`) -> every read-only tool
  result; also `playBriefing` (`src/farmbench/runner/play.ts:179`).
- Why: the missing level deletes array records but adjusts no scalar. The note
  says so explicitly: "sibling totals remain as originally reported". Real
  examples: `get_zone_alerts` `{alerts,total,nextCursor}`
  (`src/farmbench/tools/registry/observability.ts:1557-1564`),
  `get_nav_breakdown` `zonesTotal`/`lotsTotal`/`headsTotal` (`:1495-1516`),
  `get_herd_status` `animalsTotal`/`animalsCursor`
  (`src/farmbench/tools/registry/foundation.ts:727-742`),
  `get_imagery_status` `stale` (`src/farmbench/tools/registry/imagery.ts:88-97`).
  An agent can trust a total that no longer matches the rows or follow a cursor
  past the end.
- Exact fix: after projecting an array that was filtered, rewrite its sibling
  totals from the projected length, and either clamp or null the cursor; or add
  `omittedCount` per filtered array and mark totals as pre-projection.
- Regressions: positive - `alerts.length + omittedCount === total`; negative -
  a read with no filtered records is byte-identical.

## FL-02 - Medium - Noisy magnitudes are relative for additive-intent keys

- Location: `src/farmbench/runner/observability.ts` - `scaled` (`:83-85`),
  `NOISY_NUMERIC_KEYS` (`:317-324`), relative application (`:435-446`) vs the
  main observation's additive treatment (`:109-114,130-136`).
- Live caller chain: dispatcher read projection
  (`src/farmbench/runner/dispatcher-transcript.ts:72`).
- Why: `scaled` multiplies by `1 + noise`, so `healthPct: 3` means +/-300% and
  `soilTemperatureC: 1` means +/-100% on read data, while the same names mean
  +/-3 points and +/-1 C in `transformHerds`/`transformFields`. A herd health of
  80 projects to -160..320, outside the 0..100 domain.
- Exact fix: tag each key with a unit (`relative` vs `absolute`) and apply
  `value + noise` for absolute keys, clamped to the field's domain.
- Regressions: positive - `healthPct` stays in 0..100 and moves by at most 3
  points at both call sites; negative - relative keys (`soilWaterMm`,
  `feedReserveKg`, `gddAccrued`) keep their current scaling.

## FL-03 - Medium - Delayed hides only exact current-day records

- Location: `src/farmbench/runner/observability.ts` - `CURRENT_DAY_KEYS`
  (`:283-289`), delayed branch (`:431-434`), `withoutCurrentDay` (`:470-488`),
  `isCurrentDayRecord` (`:490-505`).
- Live caller chain: dispatcher read projection
  (`dispatcher-transcript.ts:72`); `playBriefing` (`play.ts:179`).
- Why: (a) only `day === currentDay` is removed, so records dated **after**
  today survive; (b) `yearIndex` is optional in the check, so a same-numbered
  day in another year is treated as current; (c) `withoutCurrentDay` does not
  recurse into object properties whose key is not a `CURRENT_DAY_KEY`
  (`:482-486` copies them verbatim), so a current-day record nested under a
  differently named key survives; (d) for arrays, `isCurrentDayRecord` uses
  `Array.some` (`:494-496`), so when the filtered entries are themselves arrays
  containing any current-day record, the whole inner array is dropped and its
  earlier records are lost; (e) records without a `day` field are never filtered.
- Exact fix: compute an absolute day for every dated record (require both day
  and year, defaulting the year from context only when truly absent), keep
  records with `absoluteDay <= currentAbsoluteDay - 1`, recurse fully into the
  payload, and never use `some` to decide a container's fate.
- Regressions: positive - a record dated tomorrow is hidden and a record dated
  yesterday is kept with its nested today-child removed; negative - a payload
  with no dated records is unchanged.

## FL-04 - Medium - Delayed clears all postings/events and leaves `noticeCount` stale

- Location: `src/farmbench/runner/observability.ts:213-240`.
- Live caller chain: prompt boundary
  (`src/farmbench/providers/prompt.ts:532`); `get_observation` projection
  (`dispatcher-transcript.ts:91`).
- Why: `activity.postings` and `activity.events` are set to `[]` (`:221-225`),
  removing yesterday's records too, while the note says only "current-day
  postings and events are withheld" (`:234-237`). `notices` is filtered
  (`:218-220`) but `noticeCount`/`noticesDropped` are not recomputed, and alerts
  with no `expiresAtTick` are kept even though the doc says only expired alerts
  remain (`:226-230`).
- Exact fix: filter postings/events by absolute day like notices, recompute
  `noticeCount` from the filtered list, and either require an expiry stamp for
  retained alerts or correct the documented rule.
- Regressions: positive - yesterday's postings remain visible and
  `noticeCount === notices.length`; negative - a same-day-only activity block
  still projects to empty.

## FL-05 - Low - Missing main observation leaves capacity and cross-references stale

- Location: `src/farmbench/runner/observability.ts:242-274`;
  `src/farmbench/engine/observe.ts:2294-2300,2322-2329`.
- Why: `fieldCount`, `workOrderCount`, `workOrderIds` and `noticeCount` are
  republished, but `capacity.active/queued/paused` (derived from work orders),
  alerts/deadlines that reference a dropped id, and `settlementBasis` ids are
  not.
- Exact fix: recompute capacity from the projected orders and drop or annotate
  references to omitted ids.
- Regressions: positive - capacity equals the projected order counts; negative
  - a projection with nothing omitted is unchanged.

## FL-06 - Low - The same level behaves differently on the observation vs tool reads

- Location: `src/farmbench/runner/observability.ts:242-255` vs `:292-315`;
  `src/farmbench/runner/dispatcher-transcript.ts:66-72`.
- Why: `missing` removes four slices from the main observation but more than
  twenty from reads (including alerts, deadlines, inventory, lots, machines);
  `noisy` is additive for some keys in the observation and relative for the same
  keys in reads.
- Exact fix: define one per-level policy table shared by both entry points.
- Regressions: positive - the same record is treated the same under both
  callers; negative - full remains identity.

## FL-07 - Low - Noisy values are unclamped

- Location: `src/farmbench/runner/observability.ts:104-116,130-136`.
- Why: water, GDD, health and feed are rescaled without bounding, so a near-zero
  or near-100 value can leave its physical range.
- Exact fix: clamp water and health to `[0, 100]` (or the engine's documented
  bounds) and feed to `>= 0`.
- Regressions: positive - health never exceeds 100 or goes negative; negative -
  mid-range values move exactly as today.

## FL-08 - Info - Mutation results bypass the projection by design

- Location: `src/farmbench/runner/dispatcher-transcript.ts:64-72`.
- Why: only `isReadOnlyTool(tool)` results are projected, so a mutation that
  echoes state is shown at full fidelity under any level. This matches the
  documented "applied only to reads" policy but limits what the level
  guarantees.
- Exact fix (if desired): project mutation *readouts* too, leaving the mutation
  itself untouched.
- Regressions: positive - action readouts obey the level; negative - settlement
  is unchanged.

## FL-09 - Info - The `full` level carries no observability metadata or report key

- Location: `src/farmbench/runner/observability.ts:189-190,194,278-280`.
- Why: `full` returns the input reference before `reportKey` is computed, so
  reports cannot group full-fidelity runs by key. This follows from the
  documented identity guarantee.
- Exact fix: attach the metadata on a copy only when a caller explicitly asks
  for it, keeping the default identity.
- Regressions: positive - a caller can group all four levels; negative - the
  default `full` path still returns the same reference.
