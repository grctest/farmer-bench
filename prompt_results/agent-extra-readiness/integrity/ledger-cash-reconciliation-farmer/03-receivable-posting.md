# Stage 3 — Receivable posting

## Question

Does a deferred payment post a receivable without disturbing cash, then settle into cash at day close, with equality maintained throughout?

## Intended contract (docs)

`lat.md/finance.md#Night settlement:13-17` says money settles nightly in fixed order. `lat.md/finance-night.md` details Night subsystems. `lat.md/scoring.md#NAV and outcomes:11` cites `deferredSaleClawbackCents` for deferred receivables. `lat.md/state-seams.md#Field and records:11` places finance state in `finance-state.ts`.

## What works

- `sign_marketing_contract` (`src/farmbench/tools/registry/markets.ts:793`) with `type:'deferred_pay'` creates an open contract with `paymentYearIndex`/`paymentDay` and `receivableCents:0` (`src/farmbench/engine/marketing-contracts.ts#signForwardContract:400-406`). `--seed 1` probe: sign ok, cash unchanged, `receivables` ledger 0.
- At delivery, `settleDueForwardContracts` (`marketing-contracts.ts#settleDueForwardContracts:481`) posts revenue to `receivables` instead of `cash` by passing `settlementAccount = contract.type === 'deferred_pay' ? 'receivables' : 'cash'` (`:798`). Controlled probe (morning day 3, with an injected corn lot): `receivables 0 → 46000c`, `finance.cashCents` unchanged at `10000000`, contract `pending_payment`, `reconciled: true`.
- Collection is gated to the evening phase (`:490-502`): when `paymentDay` arrives in the evening, the receivable is debited to cash and credited off `receivables` (`:512-539`), `cashCents` is reset from `accountBalanceCents` (`:544`), status → `settled`. Probe (evening day 10): cash `10000000 → 10046000`, `receivables → 0`, `reconciled: true`.
- `src/farmbench/engine/market-system.ts:184` calls `settleDueForwardContracts` each phase, so the evening gate is reachable through the normal tick, not only ad hoc.

## What is broken or missing for an AI agent

- **Mid-day cash does not reflect the earned revenue** — 46000c sits in `receivables` while tools/observation report `finance.cashCents` only (Stage 1). The agent has no `receivablesCents` or `pendingReceivablesCents` field to see the pending amount; it must read `activity.postings` entries.
- Collection is **evening-only** (`:491`), so a `paymentDay` reached in morning/afternoon does nothing until the evening tick — a timing seam consistent with the "reconcile only at day close" suspicion.
- Because the hub check is Night-close-only (Stage 7), a bad receivable posting during the day would not be caught until Night.

## Fix

Add `receivablesCents` / `pendingReceivablesCents` to `Observation`, expose a `get_ledger_balances` tool, and run the cash-equality guard at each phase boundary so the deferred posting is checked when it happens.

## Evidence citations

`lat.md/finance.md#Night settlement`, `lat.md/finance-night.md`, `lat.md/scoring.md#NAV and outcomes`; `src/farmbench/engine/marketing-contracts.ts#signForwardContract:400`, `#settleDueForwardContracts:481`, `:490-502`, `:512-544`, `:798`; `src/farmbench/engine/market-system.ts:184`; `--seed 1` `evidence/receivable-seed1.json`.
