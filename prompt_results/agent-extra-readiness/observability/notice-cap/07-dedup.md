# Stage 7 — Dedup

## Question

Do distinct events collide into one id or fan out into misleading duplicates?

## Intended contract (docs)

`lat.md/core-primitives.md#Identifiers` promises that `uniqueNoticeId` suffixes repeated notice bases "so several notices emitted in one tick cannot collide at the uniqueness invariant." `lat.md/invariants.md#Invariant hub` says the hub enforces uniqueness across the twelve id collections, including notices.

## What works

- `src/farmbench/core/ids.ts#uniqueNoticeId:128-133` → `#uniqueId:113-122`: unused bases pass through; repeats get `-2`, `-3`, …; `--seed 1` pure probe (`noticecap.ts` stage7) returns `'X-3'` for `uniqueNoticeId('X',[{id:'X'},{id:'X-2'}])`, `'Y'` for a fresh base, and identical results on repeated calls.
- Real emitters mostly build self-describing bases from code + scope + day/rule (e.g. `NOTICE-SAFETY-${year}-${day}`, `NOTICE-AUTO-${year}-${day}-${index}`, `NOTICE-OVERDUE-${orderId}-${year}-${day}`), so distinct events rarely share a base in the first place.
- `--seed 1` probe: across 822 notices, `uniqueIds:822`, `allIdsUnique:true`, `assertStateInvariants` (`invariantOk:true`, empty error). No collision and no invariant break in a full season.

## What is broken or missing for an AI agent

- No dedup defect was observed. The "fan out" risk is presentational, not structural: many notices share a long common base and differ only by a trailing day number (probe top families: `NOTICE-WELLBEING-0` ×365, `NOTICE-COLD-STRESS-H-001-0` ×57, `NOTICE-HERD-ATTRITION-H-001-0` ×6). Combined with lexicographic id-sort (stage 4), an agent sees dense runs of near-identical ids that are actually distinct daily events; there is no grouping/collapse in the observation.
- `uniqueNoticeId` is also reused for non-notice ids (`FUEL-*` scheduled ids at `tools/registry/machinery-logistics.ts:483-489`, `POND-*` at `engine/animal-enterprises.ts:399-402`), so its name is misleading but behavior is correct; uniqueness is checked against the correct target collection in each case.

## Fix

1. No correctness fix required. Optionally add a `code`/`kind` grouping field or a `noticeFamily` rollup count to `Observation` so repeated daily notices are not mistaken for duplicates by a text-only agent.
2. Rename the generic helper to `uniqueId` at those non-notice call sites (or add a thin `uniqueNoticeId` alias only for notice emitters) to keep the `lat.md/core-primitives.md#Identifiers` contract unambiguous.

## Evidence citations

`src/farmbench/core/ids.ts#uniqueNoticeId:128-133`, `#uniqueId:113-122`; `src/farmbench/engine/state/invariants.ts:827`; `src/farmbench/engine/machinery-system.ts:303-312`; `src/farmbench/engine/scheduler/index.ts:1004-1010,1062-1088`; `src/farmbench/tools/registry/machinery-logistics.ts:483-489`; `src/farmbench/engine/animal-enterprises.ts:399-402`; probes `noticecap.out.json#stage7`.
