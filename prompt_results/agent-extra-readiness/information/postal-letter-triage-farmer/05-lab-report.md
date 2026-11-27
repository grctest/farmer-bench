# Stage 5 — Lab report

Is a submitted lab report connected to an actual test whose value changes state?

## What works

- `receiveLetters` creates a `lab_report` letter with `lotId` and `testedValueRfv` (`src/farmbench/engine/letters.ts:249-268`), and `letterDispatchRequest` forwards both keys into the dispatch args (`letters.ts:358-361`). **[source-verified]**
- `letterDispatcher` calls `testForageLot(state, lotId, state.clock)` (`src/farmbench/tools/registry/letters.ts:41-47`). `testForageLot` (`src/farmbench/engine/forage.ts:1040-1083`) charges `FORAGE_TEST_COST_CENTS`, appends a `ForageTestRecord` with `resultDay = orderedDay + FORAGE_TEST_TURNAROUND_DAYS`, and returns the mutated state. **[source-verified]**
- The **real** test value is live and decision-bearing: forage Night resolution draws RFV on the `forage` stream (`forage.ts:560-567`), then revalues the linked inventory lot's `valueCents` and sets `testedRfv` (`forage.ts:568-589`) so sale paths scale realized price by RFV. **[source-verified]**

## What is broken / missing

- The letter's `testedValueRfv` is **never read by any consumer**. `letterDispatcher` reads only `action` (`LETTER_ACTION_KEY`, `registry/letters.ts:34,39`) and `lotId` (`LETTER_LOT_KEY`, lines 35,41). `testForageLot` takes no RFV argument and derives its result from `lot.qualityPct` plus an independent seeded noise draw (`forage.ts:564-566`). The letter's printed "test result" is therefore decorative and can disagree with the realized test that actually moves NAV. **[source-verified]**
- There is no "lab-report submission" tool distinct from `test_forage`; the docs' phrase "including a lab-report submission" is implemented as ordering a new paid test, not as submitting an existing report value. **[source-verified]**

## Fix

Either (a) make `testForageLot` accept an optional `rfv` and have `letterDispatcher` pass `letter.testedValueRfv` as the seeded, published report value, or (b) stop publishing `testedValueRfv` in the letter and label it as an untested estimate so the agent cannot mistake it for a settled test.
