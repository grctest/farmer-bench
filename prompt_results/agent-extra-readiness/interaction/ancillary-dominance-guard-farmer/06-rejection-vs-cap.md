# Stage 6 - Rejection vs cap

**Verdict:** WORKS
**Evidence:** source-verified; runtime-probed: none.

## What works

- A cap is never a rejection code: the handler returns `code: 'OK'` for both the
  zero-headroom and partial-cap branches (finance.ts:3044-3065, 3201-3204),
  with `dominanceTripped`/`dominanceBlocked` in `data`.
- Genuine refusals use non-accepted codes: `NO_OFFER` (finance.ts:2811-2828,
  2847-2868), `LICENCE_REQUIRED` (2830-2842), `NO_WORK_EVIDENCE`
  (2875-2885), `CAPACITY_EXCEEDED` (2893-2899), `UNKNOWN_NEIGHBOUR`
  (2910-2927) and `ALREADY_SETTLED` (2956-2975).
- `src/farmbench/tools/registry-types.ts#toolStatusForCode` maps `OK` to an
  accepted status and the refusal codes to `rejected`, so the dispatcher's
  failure bookkeeping sees the difference.

## What is broken or missing

- `ALREADY_SETTLED` is a legitimate refusal for a replay but is also what a
  same-day retry sees after a capped settlement; an agent that retries to "use
  the rest of the cap" accrues identical failing calls, which is the exact
  three-strike risk the persona watches for. The cap itself does not cause it,
  but the retry pattern it invites can.
- `CAPACITY_EXCEEDED` (owner-hour conflict) is a rejection that can also be
  retried identically.

## Fix

- Include `enablingTool` and the retry-safe hint ("do not retry this call
  identically; next phase resets the cap") in `ALREADY_SETTLED` and
  `CAPACITY_EXCEEDED` data so an agent does not lock itself out.
