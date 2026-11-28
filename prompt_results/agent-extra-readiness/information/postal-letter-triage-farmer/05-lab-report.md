# Stage 5 — Lab report

**Question:** is a submitted lab report connected to an actual test whose value changes state?

## What works

- The `lab_report` template carries `requiredAction: 'test_forage'` (`src/farmbench/engine/letters.ts#LETTER_TEMPLATES:23-30`) and the dispatcher branch reaches the real `testForageLot` engine function (`registry/letters.ts:40-48`), which revalues the inventory lot's tested value and `valueCents` (`src/farmbench/engine/forage.ts#testForageLot`). The mutation is real and state-connected. **[source-verified]**

## What is broken / missing

- **F2 (MEDIUM, residual):** `receiveLetters` writes `testedValueRfv` onto the letter (`letters.ts:255`), and `letterDispatchRequest` forwards it (`letters.ts:359-361`), but `letterDispatcher` reads only `action` and `lotId` (`registry/letters.ts:34-35,39-42`). `testForageLot(state, lotId, clock)` accepts no RFV: it resolves from `lot.qualityPct` plus a fresh `forage`-stream noise draw. The postal report's stated result can therefore disagree with the number that prices the lot — a disconnected lab report. **[source-verified]**

## How to fix

- Pass `letter.testedValueRfv` into `testForageLot` as the published report value and persist it on the test record (exact symbols: `src/farmbench/engine/letters.ts#letterDispatchRequest`, `src/farmbench/tools/registry/letters.ts#letterDispatcher`, `src/farmbench/engine/forage.ts#testForageLot`), or remove `testedValueRfv` from the letter so it cannot be mistaken for a settled value.
