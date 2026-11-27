# Stage 5 — Lab report

## Question

Is a submitted lab report connected to an actual test whose value changes state, and does the postal lab report reach it?

## Intended contract (docs)

`lat.md/information-programs.md#Physical letters and light triage` (lines 45–49) lists `lab_report` as a closed template with `requiredAction:'test_forage'` and reliability `high`, and says routing invokes an existing tool. `lat.md/crops.md#Forage enterprise` (line 79) says `advanceForageNight` "resolves lab results after the shared latency rule from `information-programs#Physical letters and light triage`" and that `baleForage` mints a provenance lot. The intent is that a posted report corresponds to a forage test that revalues a real lot.

## What works — the forage test itself is real

- `src/farmbench/engine/forage.ts#testForageLot:564-607` charges `FORAGE_TEST_COST_CENTS = 4_500` (line 89), records a bounded `ForageTestRecord` with `resultDay = orderDay + FORAGE_TEST_TURNAROUND_DAYS`, and is exposed by `src/farmbench/tools/registry-work-order-forage.ts#forageToolEntries:68-78` (`manage_forage action=test`, requires `lotId`).
- `advanceForageNight` (`forage.ts:298-389`) resolves the seed-addressed result at lines 356-363 (`rfv = round(baseRfv + (noise-0.5)*16)`) and at lines 364-382 writes `testedRfv` and recomputes `valueCentsPerKg = round(base × clamp(rfv/100, 0.6, 1.2))`, revaluing the matching inventory lot's `valueCents`.
- Live caller chain: `manage_forage test` → `testForageLot`; `src/farmbench/engine/labor-system.ts:549` calls `advanceForageNight` inside the shared night-domain pass, so the result resolves on the Night tick.
- Probe (state constructed with one 1000 kg hay lot, value 20 c/kg): `testForageLot` → `{ok:true, id:'FORAGE-TEST-0-1-0', costCents:4500, cashDelta:-4500, pendingTests:1}`; after advancing 3 days and the night pass → `{rfv:77, testedRfv:77, valueCentsPerKg:15, inventoryValueCents:15000, inventoryValueChanged:true}`. The tested value demonstrably changes state.
- `manage_forage status` publishes `testedRfv`, `pendingTests`, and `labTurnaroundDays` (`registry-work-order-forage.ts:126-161`), so an agent can observe the test.

## What is broken or missing for an AI agent

- **The postal lab report is not that test.** `LETTER_TEMPLATES.lab_report` body says "The enclosed forage analysis is posted with a delayed result", but the probe showed the letter carries no `rfv`, `lotId`, or `valueCents` (`LetterRecord`, `letters.ts:74-88`). The only connection to the forage turnaround constant is `dueDays: FORAGE_TEST_TURNAROUND_DAYS` (`letters.ts:23`) — a copied number, not a shared artifact.
- **The required action is not a tool and its arguments cannot call the real one.** Probe `dispatchRequest` for the opened lab letter was `{toolName:'test_forage', args:{letterId:'LETTER-0-1-1', action:'test_forage', reliability:'high'}}`. `invokeTool('test_forage')` → `UNKNOWN_TOOL`. Even after renaming to `manage_forage`, the args lack the `lotId` required by `testForageLot` (`forage.ts:566`), and `letterId` is meaningless to that function.
- **No lab-report submission tool exists.** Filtering all 403 registered tool names found no `submit_lab_report`/`lab_report` submission entry; only `manage_forage action=test` orders a test, and nothing in `src/` calls it from a letter. The prompt's "including a lab-report submission" step cannot be completed through letter routing.
- **Routing a lab letter has no effect on the test seam.** The full-year probe routed three `lab_report` letters (`test_forage`) and ended with `dispatchedCount:0`; the clean route probe showed finance/ledger/notices unchanged. No `ForageTestRecord` is created by the letter, so the $45 charge and RFV revaluation above are never triggered by the mail mechanic.
- **The semantic direction is inverted.** A *report* should deliver an already-measured value to a decision; this letter instead asks the agent to order a *new* test, while the body claims the analysis is already enclosed. The required action is decorative relative to the letter's own text.

## Fix

1. Give `lab_report` a real payload: add `lotId?: string` and `testedRfv?: number` to `LetterRecord`, populated in `receiveLetters` from an existing `ForageTestRecord` (or from a forage lot when a test is pending) rather than from prose.
2. Add a `submit_lab_report` tool in `src/farmbench/tools/registry/letters.ts` that takes `{letterId, lotId, rfv}` and writes the resolved value through the existing `advanceForageNight` revaluation path (`forage.ts:364-382`), so the posted report and the tested value are the same artifact.
3. Fix `letterDispatchRequest` to emit a real target: `{toolName:'manage_forage', args:{action:'test', lotId}}` derived from state; resolve `lotId` from the letter payload or the active forage lot, and reject with `PREREQUISITE` when none exists.
4. Change the body/title to match the action (`Request to test baled lot` vs `Forage test results`) so the required action is grounded in the letter text.

## Evidence citations

`src/farmbench/engine/letters.ts#LETTER_TEMPLATES:17-24`, `#LetterRecord:74-88`, `#letterDispatchRequest:245-264`; `src/farmbench/engine/forage.ts#testForageLot:564-607`, `#advanceForageNight:298-389` (RFV/resolution 356-382), `:89`; `src/farmbench/tools/registry-work-order-forage.ts:68-78`, `:126-161`; `src/farmbench/engine/labor-system.ts:549`; `--seed 1` probes `letters`, `dispatchRequest`, `call_test_forage`, `injectedDispatcher`, `fullYear`, and the forage contrast probe (`order`, `resolved`).
