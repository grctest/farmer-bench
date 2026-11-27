# Estate liquidity

**Verdict: PARTIAL — the cash check is real but the cost is caller-priced.** A zero-cost plan posts no fee and still earns the standing benefit.

## Design intent

[[lat.md/community-welfare.md#Succession]] points at `DEFAULT_ESTATE_COST_CENTS = 250,000` and says the plan "requires available cash for estate liquidity, debits `professional_fees` and credits `cash`". [[lat.md/finance.md#Obligations, tax, and bankruptcy]] requires obligations and fees to be ledger-posted, not invented.

## Source trace (source-verified)

- `src/farmbench/engine/succession.ts:29` `DEFAULT_ESTATE_COST_CENTS = 250_000`; `:28` comment calls it the "default provisional estate liquidity cost when none is supplied".
- `src/farmbench/engine/succession.ts:50-58` validates `estateCostCents` as a non-negative safe integer and requires `state.finance.cashCents >= input.estateCostCents`.
- `src/farmbench/engine/succession.ts:59-78` posts a balanced `professional_fees` debit / `cash` credit **only when `estateCostCents > 0`**; otherwise `ledger = state.ledger` (no posting).
- `src/farmbench/engine/succession.ts:90-93` writes the caller value into `plan.estateCostCents`; `:110` grants +5 lender standing unconditionally.
- `src/farmbench/tools/registry/operations.ts:713-715` `estateCostCents = Math.round(numberArg(input, 'estateCostCents', 250_000))`; `:716-725` rejects only negative, non-integer or cash-exceeding values; `:728-736` passes it straight through and reports it in `data`.
- `src/farmbench/engine/ledger.ts:223` `assertLedgerBalanced` guards every state check; the zero-fee branch does not post, so it stays balanced trivially.
- Repository-wide scan finds `DEFAULT_ESTATE_COST_CENTS` used only at `succession.ts:29,135,142` (the auto-file path); the tool uses a duplicated `250_000` literal at `operations.ts:714`.

## Observed state changes / rejection codes (source-derived)

- With `estateCostCents: 0`: cash check passes (`cash >= 0`), no ledger entry is posted, `SUCCESSION_PLANNED` still fires, and +5 lender standing still accrues — a free benefit.
- With a positive cost below cash: a single balanced posting moves cash to `professional_fees`; `assertLedgerBalanced` remains satisfied.
- With a cost above cash: tool returns `INSUFFICIENT_CASH` (`operations.ts:723`) with `data: { estateCostCents, cashCents }`; engine would throw `RangeError('insufficient cash for estate liquidity')` (`succession.ts:57`).

## Assessment

The prompt's "pay with nonexistent cash" attempt is rejected, but the cheaper "pay nothing" attempt is accepted. This is the highest-severity finding for this lens. Proposed fix: require the published estate cost (or a server-derived floor) at the tool and engine seam and echo any caller override as ignored.
