# 05 — Margin call

## Question

Does `optionMarginCallCents` raise a real cash debit for a short position, with `settleOptionPosition` closing it?

## Docs contract

- `lat.md/enterprise-economics.md#Options and negotiation` — `optionMarginCents` charges a short `strike × quantity × margin_pct` (the published 15–18% band); `OPTION_MAINTENANCE_MARGIN_RATE` is 0.2, set above posted margin so a modest adverse move triggers a real margin call; manual settlement refuses an open short before `optionExpired`; night settlement is expiry-gated by the same predicate.
- `lat.md/finance.md#Night settlement` — `nightlyPositionMarks` reports `marginBalanceCents` and `marginFloorCents`; `markOptionsToMarket` persists the maintenance floor.
- `lat.md/finance.md#Final finance parity pass` — `standingPriceFactor` widens the option premium by up to 10% from persisted reputation.

## Source verify

- `src/farmbench/engine/options.ts#optionMarginCents` (lines 189-213): short margin = `round(strike * quantity * contract.margin_pct / 100)`; long = 0.
- `OPTION_MAINTENANCE_MARGIN_RATE = 0.2` (line 371); `optionMaintenanceMarginPct()` returns 20 (line 374).
- `src/farmbench/engine/options.ts#optionMarginCallCents` (lines 541-575): `required = round(underlyingPriceCents * quantity * maintenancePct / 100); due = max(0, required - marginCents)`, only for `side === 'short'` and `status === 'open'`.
- Live callers: `src/farmbench/engine/market-system.ts#postOptionMarginCalls` (lines 2421-2480, called at Night by `createMarketSystem` line 579) and `src/farmbench/engine/financial-lifecycle.ts#advanceFinancialLifecycles` (lines 146-210). Both post a balanced `margin` debit / `cash` credit and increment the position's `marginCents`.
- `src/farmbench/tools/registry/advanced-systems.ts#get_options` (lines 248-301) computes the same `maintenanceMarginPct`, `maintenanceRequiredCents` and `marginCallCents` for the readout.
- `src/farmbench/engine/options.ts#settleOptionPosition` (lines 426-486) closes the position and sets `marginCents: 0`; `#optionSettlementCashFlowCents` (lines 513-539) releases `position.marginCents` once to cash via `margin` credit.
- `settle_option` refuses an open short before expiry (advanced-systems lines 1334-1348).

## Probe evidence (`seed: '1'`)

- Open short (100 corn calls, strike 400): `OPEN_SHORT.marginCents: 6000`, `marginLedgerCents: 6000`, cash credit 6000 (margin debit). `get_options` showed `maintenanceRequiredCents: 9200`, `marginCallCents: 3200` at spot 460.
- After one Night close at 462: `DAY_2_AFTER_NIGHT.marginLedgerCents: 9240` with notice `OPTION_MARGIN_CALL` "posted a 3240c margin call" (`margin:debit:3240` / `cash:credit:3240`).
- Further calls followed as the close moved: day 4 (180c), day 5 (80c), day 6 (140c), day 36 (20c), days 101/102 (140/100c), days 115-117 (60/180/140c) — 10 calls in the full year.
- Before expiry: `DAY_BEFORE_EXPIRY.positions[1].margin = 10280`; after expiry: `AFTER_EXPIRY_NIGHT.marginLedgerCents = 0`, `Option margin release OPT-0-1-2` = cash debit 10280 / margin credit 10280, `OPTION_AUTO_SETTLED` at 443c, short `realizedCents: 2000` (premium 6300 − intrinsic 4300).
- `SHORT_EARLY_SETTLE` attempt returned `PRECONDITION_FAILED` ("short options cannot be settled before expiry") with no cash change.

## Verdict

**Works for calls — real cash debit, margin asset, ledger balance, notice and release at settlement.** The margin-call loop is not cosmetic: it debits cash each night against the engine close, accumulates in the margin ledger account, notifies the agent, and is released once when the short expires.

Defect:
- **F-03**: `optionMarginCallCents` ignores `position.kind`. For a short put, `required` rises as the underlying rises (when the put moves out of the money) and falls as the underlying falls (when the put deepens in the money). The helper probe showed a short 800 put with 12,000c posted margin getting 0c call at underlying 300 (intrinsic −50,000c) and 6,000c call at underlying 900 (intrinsic 0c).

Usability note (by design, not a defect): an open short cannot be closed before expiry, so the agent's only responses to a margin call are to fund the cash debit indirectly (e.g. borrow/liquidate other assets) or wait for expiry. The docs explicitly justify this anti-mint rule, so it is recorded as a constraint rather than a finding.

## Fix

- F-03: make `optionMarginCallCents` kind-aware (calls: underlying-based; puts: strike/mark-based), route `get_options`'s `maintenanceRequiredCents`/`marginCallCents` through the same helper, and add positive/negative regression tests for call and put directions.
- Keep the twice-called Night margin pass in sync (`market-system.ts` and `financial-lifecycle.ts` currently net posted margin and do not double-charge — confirmed by the 10 single postings in the probe).
