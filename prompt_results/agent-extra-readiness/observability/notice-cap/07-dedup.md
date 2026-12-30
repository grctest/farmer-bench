# 07 — Dedup

## Scope

Check that distinct events do not collide into one id or fan out into misleading duplicates.

## What works

- `uniqueNoticeId(base, notices)` → `uniqueId` (`src/farmbench/core/ids.ts:271-280`) returns `base` if unused and suffixes `-2`, `-3`, … on collision, so distinct emissions sharing a base stay distinct.
- `stableNoticeId(eventKey)` (`src/farmbench/core/ids.ts:322-329`) returns the event key unchanged, so a caller can re-emit a stable id and dedupe against it.
- The observation path de-duplicates by id through `mergeNoticesById` (`src/farmbench/engine/observe-alerts.ts:6075`) — duplicates in state collapse to one visible record, and the latest day's emitted notice cannot fan out into misleading duplicates in the view.
- The cold-exposure comparator id is a deterministic `(year, day, machine)` key (`src/farmbench/engine/machinery.ts#machineColdExposureComparator`), so re-observing the same day does not mint duplicates.

## Evidence

- `runtime-probed` — pure `uniqueNoticeId` probe: fresh `NOTICE-SAME`, then `NOTICE-SAME-2`, then `NOTICE-SAME-3`; `stableNoticeId` returns its key; distinct bases stay distinct.
- `injected-state-probe` — 130 unique injected ids produced 100 unique visible ids (`mergeNoticesById`, sorted, no duplicates).
- `source-verified` — every emitted state notice is created through `uniqueNoticeId` or an explicit stable event key; the only suffixing route is collision, never a date-less duplicate of one event.

## Latent defect: dedup invariant misreads legitimate suffixes

- `assertNoticeStableIdReemission` (`src/farmbench/engine/state/invariants-notice-dedup.ts:55`) is called from `src/farmbench/engine/tick.ts:110-118`, gated behind `FARMBENCH_VALIDATE_SUMMARY=1`.
- It strips a trailing `-\d+` from a notice id to form an "event key", then calls `noticeDedupReport` which reports any `X` plus `X-2` pair as a `suffixedTwins` finding (`invariants-notice-dedup.ts:18-50`). A list `['NOTICE-X','NOTICE-X-2']` produced by the intended collision suffixing therefore throws `re-emitting NOTICE-X changed its notice id` (pure probe confirmed).
- Any state with two same-day emission bases (e.g. two `NOTICE-INPUT-ETA-<year>-<day>` short fills, `src/farmbench/tools/registry/inputs.ts:458`) would fail this check whenever the env flag is on.
- Fix: give `uniqueNoticeId` suffixed ids a marker that is not numeric (or include an emission index in the base at each call site), and have `noticeDedupReport` distinguish "same event re-emitted" from "same base, distinct event".

## Second dedup seam: scheduler `emit` effects ignore `uniqueNoticeId`

- `src/farmbench/engine/effects.ts:172-183` (`case 'emit'`) mints `id: NOTICE-${String(state.notices.length + 1).padStart(6, '0')}`. This is the only emitter path I found that does not use `uniqueNoticeId` or a stable event key.
- Because `state.notices` is currently append-only, ids do not collide today (the seed-1 day-1…5 natural run contained none of these ids), but any retention/pruning makes `length + 1` re-mint an existing id, and every numeric id collapses to the dedup event key `NOTICE` under the `-\d+$` rule.
- Fix: route this case through `uniqueNoticeId` with a base that names the effect (code + day), or a stable event key.

