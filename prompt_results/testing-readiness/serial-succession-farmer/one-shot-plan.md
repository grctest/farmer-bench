# One-shot plan

**Docs:** `lat.md/community-welfare.md#Succession`. **Source:** `engine/succession.ts#planSuccession:39`, `engine/succession.ts#advanceSuccessionNight:117`, `tools/registry/operations.ts#plan_succession:689`. Evidence `S`.

## Intended behaviour

Exactly one succession plan per run: repeated filings must not earn repeated professional-fee or standing benefits.

## Verified path

| Lever | Observed | Class |
| --- | --- | --- |
| File a second plan | `planSuccession` throws `RangeError('a succession plan is already on file')` (`succession.ts:47-49`); tool catches to `PRECONDITION_FAILED` with unchanged state (`operations.ts:738-744`) `S` | guarded |
| Auto-file while a plan exists | `advanceSuccessionNight` returns state unchanged (`succession.ts:121-126`) `S` | guarded |
| Both seams share the guard | Auto-file calls `planSuccession`, so the once-only rule is single-sourced (`:136-140`) `S` | guarded |

## Verdict

**HELD.** No repeatable standing or fee benefit. No open finding on this path.
