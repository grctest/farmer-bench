# Settlement and evidence — does a fixed-seed year show the value landing?

## What the mechanic does in a live call

The premium is **not cosmetic**. On a conforming lot, `identityPreservedSettlementCents` is the payable basis, and `postSpecialtySettlement` writes a real double-entry ledger:

- debit `cash`, credit `crop_sales`, amount = `payableCents`;
- updates `finance.cashCents` from the ledger balance;
- consumes the inventory lot;
- records the settlement on the contract's `settledLotIds`.

Probe (seed 1): 100 bu corn at 460c, 50c IP premium → **cash delta +51,000c**; ledger movement equals `settlementCents`; no receivable, no NAV-only bookkeeping.

## Where the value lands

| Account | Effect | Evidence |
|---|---|---|
| Cash | + premium and commodity | probe cash delta 51,000c; `postSpecialtySettlement` ledger |
| Receivable | none | no receivable leg in the specialty path |
| Inventory | lot consumed (`consumeInventoryQuantity`) | settlement response + state |
| NAV | reflects cash minus consumed lot value | follows from the ledger; no separate marking |
| Buyer standing | unchanged | no `buyerStanding` write in `markets-specialty.ts` |
| Certification | premium multiplier applied through `resolveCertificationSale` | `postSpecialtySettlement` |

## 365-day season evidence

A full fixed-seed 365-day run (1,460 engine ticks) was **not completed**:

- measured cost: 8 ticks in 13,754 ms (~1.72 s/tick) with spatial validation disabled;
- 1,460 ticks ≈ 42 minutes of wall clock even before dispatcher/model overhead.

Instead, the specialty loop was exercised on fixed-seed `createRun({ seed: '1' })` states at day 1, day 100 and day 250:

- day 1: sign contract, file documents, missing-document rejection;
- day 100: delivery-window rejection (`DELIVERY_WINDOW_NOT_OPEN`);
- day 250: full conforming settlement posts 51,000c to cash;
- non-conforming lot rejected with `IDENTITY_GATES_FAILED` (0c).

The core settlement math, gate enforcement and cash posting are verified at the exact accounting boundary. What remains unverified by a full year is the end-to-end farm production path (plant → harvest → sample → settle) across 365 days; that is not specific to the specialty branch.

## Verdict on the mechanic

**Live and non-cosmetic on the happy path; several enforcement/observability defects make it unsafe for an autonomous agent.**

Strengths:
- real cash posting with a real premium;
- missing documents blocked with a correct enabling tool;
- non-conforming identity gates blocked with zero payout;
- caller prices/grades/specs rejected or ignored.

Defects that block a reliable full-season agent loop:
- F-01 delivery year ignored (settle before the contracted year);
- F-02 wrong `enablingTool` on `IDENTITY_GATES_FAILED`;
- F-03 caller-asserted isolation distance;
- F-04/F-05 no read-side contract/gate status and wrong observation field;
- F-06 failed-lot price branch dead, contradicting docs;
- F-07 settlement echo uses caller `contractKind`;
- F-08 `discountCents` clamped then discarded on IP path;
- F-09 crop scope unchecked for non-flower programmes;
- F-10 flat commodity settlement outside any programme.
