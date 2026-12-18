# Findings and fixes - notice cap and id-sort

**Verdict: READY-WITH-GAPS.** The engine notice slice is exactly 100, sorted by
UTF-16 code units, and its counts reconcile. The provider prompt then re-slices
that id-sorted list to its last 25 with no record and no count update, notices
carry no severity, and advisory cold-exposure notices outrank persisted
actionable ones. Nothing settles from the truncated view, so these are
decision-support defects, not settlement corruption.

**Counts: Critical 0 | High 2 | Medium 5 | Low 7.**

Evidence basis: every finding cites a file/symbol pair with its live-caller
chain. No tests or season simulations were run (operator brief); committed test
sources are cited as static artifacts, never as executed results.

---

## High

### H1 - Prompt keeps the last 25 notices by id, silently

- **Where:** `src/farmbench/providers/prompt.ts#buildDayPrompt`
  (`TrimStep` `notices`, lines 701-708; `PromptWindow` assembly, lines
  917-949).
- **Chain:** `src/farmbench/providers/session.ts#runProviderDay` ->
  `buildDayPrompt` -> `src/farmbench/engine/observe.ts#cachedObservation` ->
  `src/farmbench/engine/observe-views.ts#buildObservationTail` (notices already
  `sort(byId)`, line 5233) -> `value.notices.slice(-25)`.
- **Why it is wrong:**
  - `slice(-25)` over an id-sorted list keeps the lexicographically greatest
    ids, not the newest or the most important. `NOTICE-*` ids sort before
    `POND-*`, `WEED-*` and all lowercase prefixes; `...-10` sorts before
    `...-2`. The engine's actionable-first selection is undone by this step.
  - The step is all-or-nothing: one character over budget drops up to 75
    notices at once, and it runs before every other trim step (alerts,
    transcript, postings, events, weather, reputation).
  - `PromptWindow` records `trimmedSections: ['notices']` but no dropped ids,
    no dropped enabling tools and no count. `truncatePromptToFloor` preserves
    critical alerts, not notices.
  - The rendered observation keeps the pre-trim `noticeCount`,
    `noticesDropped` and `actionableNotices`, so the model sees
    `noticeCount: 100`, 25 rows and no drop disclosure.
  - `lat.md/providers.md` (lines 79 and 81) says the prompt keeps "the newest
    25" - the code does not.
- **Fix:**
  1. Rank before slicing with the shared notice rank (severity, deadline,
     actionable, recency); never drop an actionable notice while a passive one
     remains.
  2. Add `droppedNoticeIds`, `droppedNoticeEnablingTools` and
     `noticesDroppedByPrompt` to `PromptWindow`.
  3. Update the rendered `noticesDropped`/`actionableNotices`, or add an
     explicit `noticesTrimmedForPrompt` field to the observation body.
  4. Add a provider prompt test with 100 id-sorted notices.
  5. Correct `lat.md/providers.md`.

### H2 - Advisory cold-exposure notices displace persisted actionable notices

- **Where:** `src/farmbench/engine/observe-views.ts#buildObservationTail`
  (cold notices built at lines 5151-5183, merged after persisted notices at
  5184-5199, tail slice at 5220-5228).
- **Chain:** `src/farmbench/engine/machinery.ts#machineColdExposureComparator`
  (lines 1660-1698; `basis: 'advisory-observation'`,
  `settlementInput: false`) -> `buildObservationTail` -> merged notice list ->
  `actionableNotices` tail slice keeps the last appended rows first.
- **Why it is wrong:** synthetic notices are appended last, so the tail slice
  always keeps them, while persisted notices compete for the remainder.
  `tests/unit/engine/enh-w43-observation-visibility.test.ts` (lines 68-82)
  pins that every cold-exposure notice survives beside 120 persisted notices;
  on a cold opening with no persisted notices the whole feed is synthetic
  (lines 60-66). An advisory, recomputable row can therefore evict a real event.
- **Fix:** keep synthetic comparators out of the notice budget - publish them
  as a separate bounded observation field (for example
  `coldExposureComparators`, max 8) or rank them below every persisted notice.
  Update the enh-w43 test to assert persisted notices are never displaced.

---

## Medium

### M1 - No severity, deadline or resolution; priority is pond-only

- **Where:** `src/farmbench/engine/state/record-state.ts#NoticeState` (lines
  32-45), `src/farmbench/engine/observe.ts#NoticeObservation` (lines
  2044-2056), `src/farmbench/engine/observe-views.ts#buildObservationTail`
  (priority set, lines 5206-5222).
- **Why it is wrong:** the only protected family is `POND_*`/
  `manage_fish_pond`/`harvest_fish_pond`. Notices have no severity, deadline,
  expiry or resolved flag, so the cap cannot rank anything else, and a resolved
  notice stays "actionable" forever.
- **Fix:** derive `severity`, `domain` and `deadlineDay` from `code` in one
  table (shared with the enabling-tool map), rank all actionable notices by
  `(severity, deadline, recency)` before the cap, and make the pond rule one
  entry in that ranking. Add an acknowledgement/resolution stamp for notices
  that have served their purpose.

### M2 - Actionable classification is incomplete and the alias entries are dead

- **Where:** `src/farmbench/engine/observe-alerts.ts#mappedNoticeTool` (lines
  4551-4559), `#noticeEnablingTool` (4561-4581),
  `#NOTICE_TOOL_BY_CODE` (4406-4532); `src/farmbench/engine/enabling-tool-aliases.ts`
  (lines 2-31).
- **Why it is wrong:**
  - `mappedNoticeTool` validates against the table's own raw values, while
    `enablingToolCoverageReport` resolves aliases first. The two alias entries
    are exactly the two that fail: `APIARY_HOLD_COUNTDOWN ->
    get_apiary_status` resolves to `get_apiary_quality`, and
    `FLOWER_COOLER_READOUT -> hold_flowers` resolves to `hold_produce`; neither
    resolved name is in the raw set, so both return `undefined`.
  - Real notice codes are absent from the table and carry no persisted hint,
    for example `TILE_BLOWOUT`
    (`src/farmbench/engine/agronomy-field-weather.ts`, lines 190-246),
    `BURST_PIPE` (same file, lines 277-297), `APIARY_WINTER_LOSS`
    (`src/farmbench/engine/bees.ts`, lines 1646-1652) and `HERD_PREVALENCE`
    (`src/farmbench/engine/livestock-tick.ts`, line 1231). They are classified
    passive and evicted first.
  - `scripts/check-enabling-tools.ts` scans handler refusals only, not engine
    notice emitters, so nothing fails when a new code is unmapped.
- **Fix:** pass a registry-backed predicate (`findTool`) to the coverage check,
  or validate directly with `validateRegisteredToolReference`; add the missing
  codes with their real next tools (or an explicit `noAction` reason); extend
  the enabling-tool gate to notice codes.

### M3 - Observability transforms leave the notice counters stale

- **Where:** `src/farmbench/runner/observability.ts#applyObservability`
  (`delayed`, lines 213-239; `missing`, lines 242-274, `noticeCount` overwritten
  at line 265; `withoutRecord`, lines 151-159).
- **Chain:** `src/farmbench/runner/dispatcher-transcript.ts#observationWithSessionContext`
  (lines 91-94) and `src/farmbench/providers/prompt.ts#buildDayPrompt` (lines
  540-543) both call it.
- **Why it is wrong:** `delayed` filters notices but keeps all counts;
  `missing` rewrites `noticeCount` to the visible length while
  `noticesDropped`/`actionableNotices` keep their pre-transform values. The
  published gap then implies a total smaller than the real one.
- **Fix:** recompute all three fields from the transformed list plus an
  explicit `noticesHiddenByObservability`, or rename the pre-transform fields
  rather than publishing them as the post-transform totals.

### M4 - Stable re-emission is unenforced; suffixed twins accumulate

- **Where:** `src/farmbench/core/ids.ts#stableNoticeId` (lines 315-327),
  `#uniqueNoticeId` (329-340); `src/farmbench/engine/state/invariants-notice-dedup.ts#assertNoticeStableIdReemission`
  (lines 55-78); `src/farmbench/engine/tick.ts` (lines 18-19, 110-115).
- **Why it is wrong:** `stableNoticeId` has no production caller. The only
  twin assertion runs under `FARMBENCH_VALIDATE_SUMMARY=1` with a synthetic
  `SUMMARY-<year>-<day>-<phase>` key, so its twin search can never match a real
  notice. Recurring bases such as `NOTICE-COOP-CALL-PAID`
  (`src/farmbench/tools/registry/finance.ts`, line 2685) and
  `NOTICE-CERT-PREMIUM-WITHHELD` (`src/farmbench/engine/certifications.ts`, line
  1195) mint `-2`, `-3`, ... each occurrence, consuming cap slots as apparent
  separate events.
- **Fix:** mint through `stableNoticeId(eventKey)`; run the assertion over real
  notices in the default summary tier; keep suffixes only where same-tick
  distinct events genuinely share a base, with a documented reason.

### M5 - Oversized tool-result preview drops notices entirely

- **Where:** `src/farmbench/runner/dispatcher-transcript.ts#decisionCriticalPreview`
  (lines 185-243) and `#boundToolResultData` (lines 246-281);
  `src/farmbench/runner/limits.ts` (`MAX_TOOL_RESULT_BYTES` 512 KiB,
  `MAX_TOOL_RESULT_PREVIEW_CHARS` 2,000,
  `MAX_CRITICAL_RESULT_PREVIEW_CHARS` 1,200).
- **Chain:** `src/farmbench/runner/dispatcher.ts#invokeTool` (lines
  1048-1054) applies it to every `get_observation` result.
- **Why it is wrong:** the critical payload preserves alerts, deadlines,
  `cashFlow` and due herd care, but not notices or their counts. The preview is
  a fixed-length prefix of the observation JSON, so a notice is only kept by
  accident of where the cut lands, and the critical payload never carries one.
- **Fix:** include a ranked notice slice plus `noticeCount`/`noticesDropped`/
  `actionableNotices` and bounded dropped ids in the critical payload.

---

## Low

### L1 - The notice feed is unbounded and never retired

- **Where:** `src/farmbench/engine/state/record-state.ts#NoticeState`;
  append sites across `src/farmbench/engine/**`; reads at
  `src/farmbench/engine/state/invariants.ts` (lines 316-321, 1394-1397).
- **Why it matters:** opening state is empty (`scenario.ts`, line 798) and
  nothing prunes, so both caps always bind in a season and old resolved notices
  keep consuming slots. That is what makes H1/H2/M1 matter every day.
- **Fix:** add a Night retention pass (newest N per code plus all unresolved),
  validated by the invariant hub, and persist a high-water mark so ids are not
  reused.

### L2 - Docs and pointers disagree with the code

- **Where:** `lat.md/providers.md` (lines 79, 81: "newest 25"); `lat.md/tools.md#Observations`
  and the audit prompt point `MAX_OBSERVED_NOTICES` at `observe.ts`, while it is
  defined in `src/farmbench/engine/observe-views.ts` (line 30) and only
  re-exported by `src/farmbench/engine/observe.ts` (lines 3536-3541).
- **Fix:** after H1, document the ranked rule; point the constant at its
  defining module.

### L3 - Recovery through `get_notices` loses the enabling tool and the dropped set

- **Where:** `src/farmbench/tools/registry/observe.ts#get_notices` (lines
  475-495).
- **Why it matters:** it pages raw `NoticeState` rows without the
  `noticeEnablingTool` projection, and the observation publishes no dropped ids,
  so an agent must diff ids manually to find what the cap removed.
- **Fix:** apply `noticeEnablingTool` to paged rows and publish a bounded
  `droppedNoticeIds` list on the observation.

### L4 - Notices never wake or interrupt a sleep

- **Where:** `src/farmbench/runner/phase-controller.ts#criticalAlertIds` (lines
  60-63) -> `src/farmbench/engine/realism/zone-observation.ts#criticalWakeAlerts`.
- **Why it matters:** a multi-day sleep is interrupted only by critical zone/pen
  alerts or withdrawal; a notice - even one with an enabling tool - cannot
  interrupt, and one that fell out of the slice may go unnoticed until the agent
  pages `get_notices`.
- **Fix:** include derived high/critical notices in the wake set, or document
  the exclusion and surface a post-wake summary of notices dropped during sleep.

### L5 - Delta notice arithmetic conflates eviction with resolution

- **Where:** `src/farmbench/engine/observe.ts#observationDelta` (lines
  4760-4809).
- **Why it matters:** since state notices are never removed, every
  `removedIds` entry is a cap eviction, yet it is presented like a resolved
  notice; `noticesDroppedDelta` is emitted as `0` when both sides are
  `undefined` even if `noticeCountDelta != 0` (lines 4805-4809).
- **Fix:** add `evictedIds` beside `removedIds`, and omit `noticesDroppedDelta`
  (or mark its basis unknown) unless both sides are reported.

### L6 - No uniqueness invariant on the merged notice view

- **Where:** `src/farmbench/engine/observe-alerts.ts#mergeNoticesById` (lines
  4706-4715); merge at `src/farmbench/engine/observe-views.ts` (lines 5184-5199).
- **Why it matters:** first-wins dedupe means a cross-source id collision would
  hide the later event from both the list and `noticeCount`; the hub only
  checks `state.notices`.
- **Fix:** assert merged-list uniqueness at `buildObservationTail`, or
  namespace synthetic ids.

### L7 - `uniqueNoticeId` doubles as the generic record-id allocator

- **Where:** `src/farmbench/core/ids.ts#uniqueNoticeId` (lines 329-340); call
  sites `src/farmbench/engine/farm-security.ts` (line 231),
  `src/farmbench/engine/harvest-logistics.ts` (line 100),
  `src/farmbench/engine/animal-enterprises.ts` (line 1157),
  `src/farmbench/engine/forage.ts` (line 706).
- **Why it matters:** `lat.md/core-primitives.md#Identifiers` presents it as the
  notice-identity seam, but it mints control, cart, pond and lot ids. That
  muddles ownership and hides which suffix policies are notice-specific.
- **Fix:** use the generic `uniqueId` at non-notice sites and keep a documented
  notice wrapper.

---

## Verified working (not findings)

- `MAX_OBSERVED_NOTICES` is exactly 100 and the slice can never exceed it,
  including when pond notices alone exceed the cap
  (`src/farmbench/engine/observe-views.ts`, lines 30, 5220-5233).
- The engine's notice list is fully sorted by UTF-16 code units
  (`observe-alerts.ts#byId` -> `compareCodeUnits`).
- At the engine seam `noticeCount = notices.length + noticesDropped`, and
  `actionableNotices` counts the whole merged feed (observe-views.ts, lines
  6036-6038).
- `get_observation` is registered at order 0, phase `*`, provider-visible, and
  routed through the dispatcher; `mode:'delta'` is expressible through the
  common argument vocabulary.
- Settlement never reads the truncated view: `state.notices` stays complete,
  and `scoring.ts` has no notice read.
