# Stage 8 - Evidence and settlement

**Verdict:** WORKS-WITH-GAPS
**Evidence:** source-verified; committed-artifact: lat.md; runtime-probed: none.

## What works

- A fixed-seed burst probe is feasible: notices and their enabling tools are
  deterministic state, the observation is pure, and `get_observation` returns
  `noticeCount`, `notices`, `noticesDropped` and `actionableNotices` in one
  payload (observe-views.ts:6015-6017; observe.ts:4381-4384).
- The notice invariant keeps ids unique and (under the flag) stable on re-emission, so a probe can assert uniqueness exactly.

## What is broken or missing

- No committed probe provokes >100 notices and checks that (a) `noticeCount` is
  the total, (b) dropped ids are actually absent, (c) every kept actionable
  notice survives the prompt trim. The only tests are unit-level around ids.
- The final prompt is the artifact the model sees, and `transcript.json` stores
  prompts; a probe could compare it, but nothing does.

## Fix

- Add a unit/dispatcher probe that appends 120 actionable notices with distinct enabling tools, then asserts: `notices.length === 100`, `noticeCount === 120`, `noticesDropped === 20`, all ids unique and sorted, and after `buildDayPrompt` at a small budget that every dropped notice id is listed in the window (which today it is not).
