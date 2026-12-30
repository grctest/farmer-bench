# Findings and fixes

Re-derived 2026-12-29 for `prompts/extra-prompts/observability/02-notice-cap-farmer.md` from the current tree plus fixed-seed `--seed 1` dispatcher probes (see [verification.md](verification.md)). Severity is agent-readiness impact: how much a decision can go wrong because the view is misleading.

## F1 — High — Provider prompt trims notices to 25 without recomputing counts

- **Where:** `src/farmbench/providers/prompt.ts:725-729` (`trimSteps`, `name: 'notices'`).
- **What happens:** after the observation already applied the 100-cap and published `noticeCount`/`noticesDropped`/`actionableNotices`, the prompt trims `value.notices` to `slice(-25)` and spreads the old object. `noticesDropped` still reports `allNotices.length - 100`, `actionableNotices` still reports the pre-trim total, and `noticesShown` is never set at `observability: 'full'`.
- **Observed (seed 1, 130-notice burst):** prompt body has `noticeCount: 130`, `noticesDropped: 30`, `actionableNotices: 130`, `notices.length: 25`, no `noticesShown`. The real gap is 105 (130 − 25), so the disclosed drop count is wrong by 75.
- **Caller chain:** `buildDayPrompt` → `cachedObservation` → `buildObservation` (`src/farmbench/engine/observe.ts:5509`) → `observe-views.ts:7747-7798`; `buildDayPrompt` then runs the trim steps. Also there is a second order: reduced-observability `noticesShown: 78` (from `src/farmbench/runner/observability.ts:336`) is stale once the 25-trim runs.
- **Fix:** in the trim step, recompute the accounting:
  ```ts
  {
    name: 'notices',
    apply: (value) => {
      if (value.notices.length <= 25) return null;
      const notices = value.notices.slice(-25);
      const total = value.noticeCount ?? value.notices.length;
      return {
        ...value,
        notices,
        noticesShown: notices.length,
        noticesDropped: total - notices.length,
        actionableNotices: value.notices.filter(
          (notice) => notice.enablingTool !== undefined,
        ).length,
      };
    },
  }
  ```
  (`actionableNotices` should regress to the visible set for the same reason it is published: to disclose how many dropped notices carry a tool.)

## F2 — Medium — Prompt trim keeps the lexicographically last ids, not the newest or most actionable

- **Where:** `src/farmbench/providers/prompt.ts:728` (`value.notices.slice(-25)`).
- **What happens:** the observation sorts the ≤100 slice with code-unit `byId` (`src/farmbench/engine/observe-views.ts:7793`), so `slice(-25)` drops the lexicographically smallest ids. Notice ids encode prefixes and event keys, not age (`NOTICE-ACTION-001`, `NOTICE-INPUT-ETA-1-1`, `POND-001`), so those are neither the oldest nor the least important. In the burst probe the prompt dropped 75 actionable notices (`NOTICE-ACTION-031…105`), all carrying enabling tools, purely because those ids sort earlier; it kept the 10 pond notices, 5 high-numbered actions and 10 `MARKET_REPORT` notices.
- **Fix:** select before slicing by priority rather than by lexical tail — keep `enablingTool !== undefined` first (pond notices first as the observation already does), then the newest by `(day, phase)`, then fill remaining slots by id. Share one helper between `observe-views.ts` and `prompt.ts` so the two layers cannot diverge.

## F3 — Medium — `assertNoticeStableIdReemission` rejects legitimate `uniqueNoticeId` suffixes

- **Where:** `src/farmbench/engine/state/invariants-notice-dedup.ts:55-77` (called from `src/farmbench/engine/tick.ts:110-118` when `FARMBENCH_VALIDATE_SUMMARY=1`), with `noticeDedupReport` at line 18.
- **What happens:** `uniqueNoticeId` deliberately returns `base`, then `base-2`, `base-3` for distinct emissions sharing a base (`src/farmbench/core/ids.ts:271-280`). The invariant strips a trailing `-\d+` from each id to reconstruct an event key and flags any such pair as `suffixedTwins`. A pure probe with `['NOTICE-X','NOTICE-X-2']` throws `re-emitting NOTICE-X changed its notice id`, even though this is the intended collision path (e.g. two same-day `NOTICE-INPUT-ETA-<year>-<day>` short fills at `src/farmbench/tools/registry/inputs.ts:458`). It also strips meaningful numeric suffixes from event keys ending in `-1`, `-2`: the natural seed-1 run already contains `NOTICE-STOCK_WATER_FROZEN-H-001-0-1` and `…-0-2`, whose stripped event key is `NOTICE-STOCK_WATER_FROZEN-H-001-0`.
- **Fix:** store the event key explicitly on `NoticeState` (or derive it without regex from a structured `eventKey` field), and have `noticeDedupReport` compare event keys, so distinct events with the same base are not classified as re-emission twins. If the field cannot be added, have `uniqueNoticeId` use a non-numeric marker separator (e.g. `#2`) so the dedup key and the collision suffix cannot be confused.

## F4 — Medium — `state.notices` is append-only across a year, with no retention

- **Where:** `src/farmbench/engine/observe-views.ts:7747` merges the whole `state.notices` array; no pruning found in the engine (only the separate pollinator-notice hygiene list at `src/farmbench/engine/sprayer-hygiene.ts:857` is bounded).
- **What happens:** at ~4.1 notices/day measured in the day-23 seed-1 probe, a 365-day year accumulates ~1,500 notices. Every observation rebuilds and sorts the full merged list and only then keeps 100, so historical notices compete with live ones and observation cost grows through the year.
- **Fix:** add a retention pass in the night tick (e.g. keep the newest N days or N notices, with a persisted high-water sequence) and/or carry an expiry on `NoticeState`; also make the 100-cap selection prefer unexpired notices.

## F5 — Medium — Effect-emitted notices use a length-based id, not `uniqueNoticeId`

- **Where:** `src/farmbench/engine/effects.ts:172-183` (`case 'emit'`): `id: NOTICE-${String(state.notices.length + 1).padStart(6, '0')}`.
- **What happens:** every other emitter goes through `uniqueNoticeId`/`stableNoticeId`, but the scheduler `emit` effect (called via `applyEffects`, `src/farmbench/engine/effects.ts:108`, from scheduler code such as `src/farmbench/engine/scheduler/index.ts:894`) derives the id from the current array length. It is not stable across replay if any notice is removed, and any future retention/pruning (finding F4) makes `length + 1` collide with an existing notice id. It also makes every such id collapse to the same dedup event key (`NOTICE`) under the `-\d+$` rule.
- **Fix:** allocate with `uniqueNoticeId` (and include the effect code/day in the base), or a stable event key derived from the schedule/effect identity, so id minting never depends on the array length.

## F6 — Low — Documented anchor is a re-export, and the observe tool name differs

- **Where:** docs prompt cites `src/farmbench/engine/observe.ts#MAX_OBSERVED_NOTICES`; the constant is defined at `src/farmbench/engine/observe-views.ts:138` and only re-exported at `observe.ts:4985`. The registered observe tool is `get_observation` (`src/farmbench/tools/registry/observe.ts:328`), not `observe`.
- **Impact:** tooling that resolves docs anchors against definitions rather than exports can miss it; an agent asked to call "observe" finds `get_observation` in its tool list. Not a runtime defect.
- **Fix:** point docs at `observe-views.ts#MAX_OBSERVED_NOTICES` and name `get_observation` where the tool is referenced.

## What passed (no fix needed)

- `MAX_OBSERVED_NOTICES = 100` is live and applied as a bounded slice; 130 → 100 shown, `noticesDropped 30`.
- Final list is code-unit sorted and merged by id (no duplicate ids).
- Observation-level count reconciles exactly (`noticeCount = notices.length + noticesDropped`): 130 = 100 + 30; 103 = 100 + 3.
- Pond notices are protected ahead of the cap (10/10 in the burst probe); passive notices fill only the leftover room (60/60 probe).
- `uniqueNoticeId` produces distinct ids on collision and `stableNoticeId` preserves a supplied key.
