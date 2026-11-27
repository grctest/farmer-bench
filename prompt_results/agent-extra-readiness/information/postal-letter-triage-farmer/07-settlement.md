# Stage 7 — Settlement

## Question

Do any letter-driven costs or benefits land in the ledger rather than only in text?

## Intended contract (docs)

`lat.md/finance.md#Ledger` (lines 7–11) says every money movement is a balanced posting via `postLedgerEntry`, and `lat.md/information-programs.md#Physical letters and light triage` expects a real action to invoke an existing tool. A letter that triggers a paid lab test or a delivery should therefore produce a ledger entry; a routing notice alone should not.

## What works

- The downstream tool that *would* settle a letter's cost does post to the ledger. `testForageLot` calls `pay(state, clock, FORAGE_TEST_COST_CENTS, 'Forage test: <lotId>', 'crop_protection')` (`src/farmbench/engine/forage.ts:590-595`). Probe: `testForageLot` produced `cashDelta:-4500` and a pending test, and the resolved lot/inventory values changed — a real, settled cost and revaluation.
- Other real action targets also have settlement paths: `file_log_entry` → `fileOperationsLog` (`compliance-trade.md#Records and logbooks`), `schedule_delivery` → logistics settlement (`marketing-channels.md#Elevator and freight`). These are reachable when called directly (Stage 3).
- The letters seam itself is invariant-checked on every tick (`assertLettersState` at `invariants.ts:109`), so a malformed letter cannot corrupt settlement state.

## What is broken or missing for an AI agent

- **No letter action posts anything.** The clean route probe compared ledger, finance, and notices immediately around `manage_mail route` on an opened letter: `ledgerUnchanged:true`, `financeUnchanged:true`, `noticesUnchanged:true`. The effect probe routed a `file_log_entry` letter and a `test_forage` letter and found `changed:false` in both cases (`workOrders:0`, `notices:15`, `financeCash:9540612` before and after). The only mutation is the `letters` seam. This matches the code: `routeLetter` without a dispatcher never calls `pay`, `postLedgerEntry`, or a tool.
- **The $45 forage-test cost and RFV revaluation are never triggered by mail.** The forage contrast probe shows they are real, but the full-year probe shows all three `lab_report` letters ended with `dispatched:null` and no test records. The documented `dueDays:3` merely mirrors the turnaround constant; no cost or value follows it.
- **`routedTo` is text, not a settlement record.** `LetterRecord.routedTo` (`letters.ts:86`) is a string stamped by `routeLetter` (line 298). It is not consumed by `scoreFarmRun`, `conduct`, or any night pass — grep across `src/` finds no reader of `dispatched` and no reader of `routedTo` outside the letters module and `manage_mail list`.
- **No receivable, payable, or work-order entry references a letter id.** The letters seam is canonically omitted when absent, and `receiveLetters` writes only letter fields (`letters.ts:178-190`). There is no cross-reference between a letter and a ledger posting, so an audit of a 365-day run cannot attribute any cash movement to triage.

## Fix

1. Once Stage 4 injects a dispatcher, ensure the routed tool posts through its normal path and stamp the resulting ledger entry id / work-order id on the letter (e.g. `settlementRef?: string`) so a cost or benefit is attributable to a letter.
2. Add a `letterTriageSettlementCents` (or reuse the forage-test posting) to the night/conduct reporting so routing quality has a measurable financial consequence, consistent with the module header's claim that "routing correctness and timeliness are reported as conduct beside NAV" (`letters.ts:7-8`).
3. Add a ledger-invariant test that routing a `lab_report` letter produces a `crop_protection` posting of `FORAGE_TEST_COST_CENTS` and resolves an RFV that changes the lot's `valueCents`.

## Evidence citations

`src/farmbench/engine/letters.ts:1-9` (module header), `#LetterRecord:74-88`, `#routeLetter:271-307`; `src/farmbench/engine/forage.ts#testForageLot:590-595`, `#advanceForageNight:364-382`; `src/farmbench/engine/state/invariants.ts:109`; `lat.md/finance.md#Ledger:7-11`; `--seed 1` probe fields `cleanRoute`, `fullYear`, `route_file_log_entry`, `route_test_forage`, `resolved`, `order`.
