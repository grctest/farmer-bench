# Stage 3 - Cap mechanics

Question: is `MAX_OBSERVED_NOTICES` exactly 100, and does a burst push a late
notice out of the feed?

**Result: works with a priority inversion.** The cap is exactly 100 and a burst
does evict notices, but the slice is not a plain last-N of the feed: it is a
two-tier actionable-first selection with a pond-only protected tier. Synthetic
advisory cold-exposure notices sit at the tail and are therefore retained ahead
of persisted actionable notices.

## The constant

`src/farmbench/engine/observe-views.ts#MAX_OBSERVED_NOTICES = 100` (line 30).
`src/farmbench/engine/observe.ts` re-exports it (lines 3536-3541); the definition
is in `observe-views.ts`, not `observe.ts` as the prompt text suggests.

## The algorithm

Inside `src/farmbench/engine/observe-views.ts#buildObservationTail` (exported at
line 4896):

1. `allNotices = mergeNoticesById([...state.notices mapped to NoticeObservation, ...coldExposureNotices])`
   (lines 5184-5199). `mergeNoticesById`
   (`src/farmbench/engine/observe-alerts.ts`, lines 4706-4715) keeps the first row
   per id, so order is persisted-emission order followed by synthetic notices.
2. `actionableNotices = allNotices.filter(n => n.enablingTool !== undefined)`,
   `passiveNotices` the complement (lines 5200-5205).
3. `priorityIds` is built only from actionable notices whose code starts with
   `POND_` or whose enabling tool is `manage_fish_pond`/`harvest_fish_pond`
   (lines 5206-5219).
4. `keptOther = non-priority actionable.slice(-(100 - keptPriority.length))`
   (lines 5220-5225) - the tail by emission order, i.e. the most recently
   appended non-pond actionable notices.
5. `keptActionable = [...keptOther, ...keptPriority].slice(-100)`
   (lines 5226-5228). When `keptPriority.length <= 100` this is exactly
   `keptOther` plus every priority notice.
6. `passiveRoom = 100 - keptActionable.length`; passive notices fill only the
   remainder with their own tail `slice(-passiveRoom)` (lines 5229-5232).
7. The final list is sorted by id: `.sort(byId)` (line 5233), and
   `noticesDropped = allNotices.length - notices.length` (line 5234).

The cap can never be exceeded: `keptActionable` is sliced to 100 and
`passiveRoom` is non-negative, so `notices.length <= 100` for every input,
including more than 100 pond notices.

So the answer to "is it a last-N slice of the notices?" is **no**: it is a
last-N slice of *actionable* notices, with pond notices hoisted, passive notices
only filling leftovers, and the result re-sorted by id afterwards.

## Burst evidence (committed test sources, not run)

- `tests/unit/engine/p0-observation-pipeline.test.ts`, "notice slice": 120
  notices with 40 actionable yields 100 visible, `noticeCount 120`,
  `noticesDropped 20`, `actionableNotices 40`. With 140 actionable it yields
  100 visible and `noticesDropped 40`.
- `tests/unit/engine/enh-w43-observation-visibility.test.ts` asserts the visible
  list is sorted by code units and reconciles `noticesDropped = noticeCount -
  notices.length`.

A burst therefore does push notices out, and the drop is disclosed by count.

## Findings

### H2 - Advisory cold-exposure notices outrank persisted actionable notices

- **Evidence:** `buildObservationTail` appends `coldExposureNotices` *after*
  `state.notices` (lines 5151-5199). `machineColdExposureComparator` marks them
  `basis: 'advisory-observation'`, `settlementInput: false`
  (`src/farmbench/engine/machinery.ts`, lines 1640-1697). Because they are
  appended last, the `slice(-N)` in step 4 keeps them first, and
  `tests/unit/engine/enh-w43-observation-visibility.test.ts` (lines 68-82)
  explicitly asserts that **every** cold-exposure notice survives while 120
  persisted notices compete for the same 100 slots. On a cold opening with no
  persisted notices the same test shows the entire notice feed is cold-exposure
  rows (lines 60-66).
- **Impact:** a synthetic, recomputable advisory can displace a persisted notice
  that records a real event with an enabling tool. The agent sees the advisory
  comparator but not the real event.
- **Fix:** merge synthetic notices into the actionable pool *before* the tail
  slice and give them a lower rank (or a separate bounded field such as
  `coldExposureComparators`) instead of the notice feed; never let a
  `settlementInput: false` row consume a persisted notice's slot.

### M1 - Priority protection covers only the pond family

- **Evidence:** `priorityIds` filters `POND_*`/`manage_fish_pond`/
  `harvest_fish_pond` only (lines 5206-5219). Everything else actionable is a
  plain tail slice, and nothing at all protects a notice carrying a deadline or
  a critical code.
- **Impact:** the only thing "priority" means is "pond". A burst of 100 newer
  routine actionable notices evicts an older `BURST_PIPE` or
  `MACHINE_BREAKDOWN` notice just the same.
- **Fix:** rank by a derived severity/deadline (see stage 6), not by one code
  family; keep the pond rule as one entry in that ranking.

### What works (not findings)

- The cap is exactly 100 and cannot be exceeded on any branch.
- The published list is fully sorted by UTF-16 code units after selection
  (`byId` delegates to `compareCodeUnits`,
  `src/farmbench/core/canonical.ts`).
- `noticeCount`, `noticesDropped` and `actionableNotices` are computed from the
  same merged list (lines 6036-6038), so the engine seam is internally
  consistent.
