# 65 Stage 6 — Cash interplay (prepaid, payable wall, interest, carry cost)

## Evidence matrix

| Item | Evidence | File:symbol |
|---|---|---|
| Tool/schema | `get_upcoming_obligations` / observation cash-flow are reads; finance tools (credit) separate | `engine/finance/obligations-night.ts#upcomingObligationItems:61` |
| Registration | Finance group in registry | `tools/registry/finance.ts` (group exists; not re-traced line-by-line here) |
| Handler | Payable wall aggregates wages payable, scheduled kinds in `PAYABLE_SCHEDULED_KINDS`, recorded obligations, term loans… within horizon | `obligations-night.ts:51-56,83-140` |
| Mutation | Interest: `accrueInterest` (finance Night) + `creditDecision/creditRatePct` gate new credit. Carry: `inventoryCarryChargeNight` in finance Night composer (below) | `engine/finance.ts#accrueInterest:367`; `engine/credit.ts#creditDecision:259`, `#creditRatePct:231`; `engine/finance-system.ts:68-114,202` |
| Night caller | Finance system Night chain includes carry charge before covenant finalisation; interest accrual pass in same chain | `finance-system.ts#createFinanceSystem:143-210` |
| State | `scheduled[]`, `labour.wagesPayableCents`, `finance.termLoans`, inventory lots | as above |
| Observation | Payable wall via obligations tool + `Observation.cashFlow`; prepaid exposure via `pendingInputs` + `inputOrdersInTransitCents` (inputs) — **not** in payable wall (IB-05) | `observe-views.ts:2896`; `input-market.ts:1121` |
| Ledger/NAV | Prepaid debits reduce cash immediately (order time, not delivery); carry debits `storage`/credits `cash`; interest accrues to debt accounts | `input-market.ts:903-915`; `finance-system.ts:89-105` |
| Evidence class | source-verified | — |
| Gate verdict | **Partial — IB-02 resolved; IB-05 confirmed** | below |

## IB-02 resolved — confirmed source-verified

`INVENTORY_CARRY_RATE_PER_DAY=0.0001`, `INVENTORY_CARRY_MAX_CENTS_PER_NIGHT=100_000`
(`finance-system.ts:65-66`). `inventoryCarryChargeNight:68` charges
`max(1, round(lot.valueCents×0.0001))` per lot, capped nightly, **only when
any supply-shock record is active**, wired at `:202` in
`createFinanceSystem`. So a real (if small and shock-conditional) carrying
cost exists — narrative-only claim would be false today. Residual gaps:
(a) applies to **all** inventory lots when **any** shock is active, not only
shocked categories; (b) posts no notice — visible only in ledger
(`Inventory carry under active supply shocks` memo); (c) lot `valueCents`
unchanged, so repeated nightly charges are pure cash drain with no
inventory-value signal in quotes.

## IB-05 still open — confirmed, with double-count nuance

`PAYABLE_SCHEDULED_KINDS = {contractor_booking, lease_payment,
coop_capital_call, CROP_SHARE_KIND}` (`obligations-night.ts:51-56`);
`input_delivery` (and `fuel_delivery`) are skipped at `:110-111`.
Nuance the fix must respect: input deliveries are **prepaid** — cash already
left at order time — so adding `amountCents` to future-payable totals would
double-count. The defect is visibility, not solvency math: the wall and
cash-flow projection cannot show committed deliveries/ETAs, forcing agents
to consult `pendingInputs` separately (inputs only; fuel excluded, 01).
Exact fix in findings (65-M5/IB-05): surface prepaid scheduled deliveries as
a distinct flagged section excluded from payable totals.

## Gates

- **Exposed: Partial** — wall exists; prepaid deliveries invisible in it.
- **Reachable/Executed: Pass** — interest + carry execute Nightly via finance composer.
- **Effective: Partial** — credit cost real; carry real but overbroad/silent.
- **Observable: Partial** — ledger memo only for carry; no alert/observation field.
- **Settled/durable: Pass** — prepaid/carry/interest post once per Night/order.
- **Repeatable/economical: Partial** — bulk-buying ties up prepaid cash with
  no modeled financing charge except shock-conditional carry; operating-line
  interest only bites if drawn (agent choice), so JIT vs bulk cash cost is
  mostly opportunity cost outside the model (disclosed, not hidden).

Findings → **65-M5 (IB-05)**, **65-L3** (carry breadth/observability).
