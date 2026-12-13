# Stage 5 - Trim steps

Trace each `trimSteps` cut in order.

## What the source shows (verified)

`buildDayPrompt`'s `trimSteps` (`src/farmbench/providers/prompt.ts:693-867`),
applied in order only while the rendered prompt is over budget
(`:865-871`); each applied step is pushed to `trimmedSections` (`:870`):

| # | step | cut | lines |
|---|---|---|---|
| 1 | notices | keep the **last 25 by id** when over 25 | `:695-701` |
| 2 | alerts | keep the first 25 ranked, plus up to 8 deadline-bearing extras | `:702-740` |
| 3 | transcript | activity transcript to the last 5 | `:741-757` |
| 4 | postings | activity postings to the last 25 | `:758-770` |
| 5 | events | activity events to the last 25 | `:771-783` |
| 6 | infrastructure | drop the slice | `:784-792` |
| 7 | externalities | drop the slice | `:793-801` |
| 8 | activity | postings/events to the last 5 | `:802-820` |
| 9 | tool-transcript | today's transcript from 5 to 2 entries | `:821-831` |
| 10 | opportunities | drop (unless `preserveDecisionSections`) | `:832-839` |
| 11 | weather | drop | `:840-848` |
| 12 | reputation | drop | `:849-855` |
| 13 | yesterday | drop | `:856-867` |

Alerts are ranked before the cap (`selectPromptAlerts`,
`alertPriority` then id, `:238-260`), so step 2 removes the lowest-priority
alerts first - except that the deadline extras are appended after the ranked
cap.

## Defect

- **PB-01 (Medium)** - the notice step keeps the last 25 by id, but the
  observation's notice cap is **actionable-first** and then sorts the kept slice
  by id (`src/farmbench/engine/observe-views.ts:4540-4576`). A pure id-order tail
  can therefore discard actionable notices (with enabling tools) and keep
  passive ones, undoing the priority selection. No dropped notice ids are
  recorded in the window.

## Verdict

**Order is as documented and alert trimming is priority-aware; notice trimming
is not.**
