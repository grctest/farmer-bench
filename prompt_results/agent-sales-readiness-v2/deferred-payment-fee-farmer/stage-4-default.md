# Stage 4 — Default

Question: does `BUYER_DEFAULT_HAIRCUT_PCT` apply to the outstanding receivable once,
without also double-charging the storage fee?

## What works (source-verified + runtime-probed)

- The haircut is applied at the deferred-pay payment step only, once: `settleDueForwardContracts`
  checks `programsState.applications.includes(buyerDefaultKey(contract.id))`
  (`marketing-contracts.ts:1019-1022`), then
  `haircutCents = Math.round(receivableCents * BUYER_DEFAULT_HAIRCUT_PCT)` (line 1023).
  `BUYER_DEFAULT_HAIRCUT_PCT = 0.5` (line 147); the published recovery rate
  `BUYER_DEFAULT_COLLECTION_RECOVERY_PCT = 0` (line 171) books no collection row.
- On default the posting is balanced: `cash` debited `paidCents` and `marketing` debited
  `haircutCents`, `receivables` credited the full `receivableCents`
  (`marketing-contracts.ts:1026-1053`, memo
  `Deferred payment received (buyer default haircut ...c): <id>`), and the contract's
  `receivableCents` is zeroed (line 1060-1074). Standing is hit, the buyer is blacklisted,
  and defaults increment (lines 1109-1160).
- The default marker is read by one path, and the seller-shortfall path uses a distinct
  `seller_shortfall:` key so a farm-side shortfall cannot haircut its own receivable
  (`marketing-contracts.ts:153-160`, 1505-1520; test
  `tests/unit/engine/p0-contracts-integrity.test.ts` "a seller-shortfall marker never
  haircuts the deferred receivable").

## What is broken

1. **No public tool writes `buyer_default:`.** The only writer in the codebase is tests
   (`tests/unit/engine/markets-slot-depth.test.ts`, `p0-contracts-integrity.test.ts`) and a
   seed in `_elysia`; `src/farmbench/tools/**` has no `buyer_default` write
   (`src/farmbench/tools/registry/market-channels.ts` only clears it via
   `appeal_contract_default`). `lat.md/marketing-channels.md:37` documents this honestly:
   "no current public workflow writes that marker, so buyer nonpayment is not yet a
   reachable end-to-end event." So in a real 365-day run the default haircut can never
   trigger — it exists only as state injection.
2. **The "no double-charged storage fee" clause is vacuous**: there is no storage fee to
   double-charge (stage 2). A fee wired at delivery would still need to be explicitly
   excluded from the haircut base or applied to par value; today `haircutCents` is computed
   on the full `receivableCents`.
3. **NAV does not price the default risk.** `NAV_BUCKET_BASES.receivables = 'par'`
   (`src/farmbench/engine/scoring.ts:145`, 1172) values the pending receivable at 100%, so
   a buyer default is invisible until it books a 50% loss at collection.
4. **No default-event reason or evidence is created** when a buyer is marked; the appeal
   path (`appeal_contract_default`, `market-channels.ts:298`) requires corroborating evidence
   that only a marker, safety sign-off, or force-majeure record provides.

## Runtime probe (seed 1)

Set a `pending_payment` contract with `receivableCents: 460000` at day 40 evening, inject
`buyer_default:FWD-0-1-0001` into `programsState.applications` (no tool can do this), then
`end_phase`:

- result: `status: 'settled'`, `receivableCents: 0`;
- ledger memo: `Deferred payment received (buyer default haircut 230000c): FWD-0-1-0001`;
- buyer blacklisted: `blacklistedBuyers: ["spot_elevator"]`, `defaults: 1`.

So the arithmetic and once-only behavior are correct; the reachability is the blocker.

## Status

- Evidence class: `runtime-probed (seed 1)` (state-injected marker) + `source-verified`.
- Outcome: **wired but unreachable**; no double-charge of a fee because no fee exists.
- Findings: F-03 (Medium), F-06 (Low), F-01 (High).

