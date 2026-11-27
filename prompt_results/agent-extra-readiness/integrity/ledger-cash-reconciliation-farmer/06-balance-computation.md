# Stage 6 — Balance computation

## Question

Is `accountBalanceCents` the authoritative ledger sum used by the equality check?

## Intended contract

`lat.md/finance.md#Ledger`: `accountBalanceCents` is the ledger cash sum that must equal `finance.cashCents`.

## Evidence

- **Source-verified:** `src/farmbench/engine/ledger.ts#accountBalanceCents:203-221` computes the signed balance from `debitsCents`/`creditsCents` with the account's normal-direction sign; it is called by `assertLedger` (`invariants.ts:988,995`), `profitAndLossCents:258`, `trialBalanceCents:270`, `balanceSheetCents:290`, `closePeriod:348`, and by tools to reset cash (`advanced-systems.ts:1657`, `wildlife.ts:649`).
- **Runtime-probed:** direct calls returned `10,000,000 → 9,997,000 → 8,527,000` matching `finance.cashCents` exactly after each posting.

## Verdict

**Works.** No finding at this stage.
