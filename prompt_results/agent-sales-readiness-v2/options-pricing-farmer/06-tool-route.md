# 06 — Tool route

## Question

Do `open_option` and `settle_option` dispatcher actions mutate real state and post cash?

## Docs contract

- `lat.md/tool-catalog.md#Info, compliance, and systems#Water and advanced systems` — `advancedSystemsToolEntries` adds negotiation, options, ecosystem markets and supply shocks.
- `lat.md/tools.md#Agent tools#Dispatcher sessions` — `invokeTool` enforces validation, idempotency and transcript recording; every call returns a state hash and NAV.
- `lat.md/finance.md#Final finance parity pass` — `get_upcoming_obligations` names option deadlines with enabling tools.

## Source verify

- `src/farmbench/tools/registry/advanced-systems.ts` exports `advancedSystemsToolEntries` (lines 3211-3237), including `optionsTool` (`get_options`), `openOptionTool` (`open_option`, line 1006) and `settleOptionTool` (`settle_option`, line 1303).
- `open_option` resolves the contract from `context.catalog.options.contracts`, validates side/quantity/strike/dates, reads the engine close, calls `openOptionPosition`, posts premium/margin via `postLedgerEntry`, posts the exchange fee via `postExchangeFee`, updates `state.options.positions` and `state.finance.cashCents`, and returns `stateHash`/`navCents`.
- `settle_option` looks up the position by id, rejects unknown/already-settled positions, blocks open shorts before expiry, derives the exercise decision from `optionInTheMoney(position, engineClose)` (ignoring caller `exercise`), posts settlement and margin release, and updates the position status.
- `src/farmbench/tools/registry/finance.ts` adds an `option_expiry` obligation (lines 291-294); `observe-alerts.ts#namedDeadlines` adds an option expiry deadline naming `settle_option` (lines 874-884); `observe-alerts.ts` maps `OPTION_MARGIN_CALL`/`OPTION_AUTO_SETTLED` to `get_options` (lines 5640-5641).
- All four option tools are `phase: '*'` and admitted by `availableToolsForState` (probe `OPENING.optionTools`).

## Probe evidence (`seed: '1'`)

- `OPEN_LONG`: `open_option` returned `OK`, `stateHashChanged: true`, persisted `OPT-0-1-1`, and cash changed by −6305c (6300 premium + 5 fee). `OPEN_SHORT`: `OK`, persisted `OPT-0-1-2`, cash +295c (premium 6300 − margin 6000 − fee 5), margin ledger 6000.
- `SHORT_EARLY_SETTLE`: `settle_option` on the open short returned `PRECONDITION_FAILED`; cash unchanged.
- `SETTLE_LONG_FORGED_PRICE`: `settle_option` returned `OK`, `reason: "exercised"`, `cashCents: 7500` (spot 475 − 400 = 75 × 100), `feeCents: 5`, `realizedCents: 1200`, and updated the position to `exercised`.
- Full-year: 19 option-related ledger postings (`YEAR_END.optionPostingCount`) across open, margin, fee, 10 margin calls, manual settle and auto-settle/margin release; all `state` updates passed invariant checks and `assertLedgerBalanced` = true.
- The `get_option_contracts` route exists but cannot receive its handler arguments (F-01); `get_options` works and reports both positions.

## Verdict

**Works.** Both `open_option` and `settle_option` are exposed, reachable, schema-validated, state-mutating and ledger-posting; the dispatcher returns a changed state hash and NAV. The option deadline/notice wiring points the agent at `settle_option` / `get_options`.

Gaps:
- F-01 affects the adjacent read route (`get_option_contracts`).
- F-05: some accepted keys are not honoured/echoed.

## Fix

- F-01 and F-05 as in [findings-and-fixes.md](findings-and-fixes.md). No change is needed to the open/settle state mutation or ledger posting itself.
