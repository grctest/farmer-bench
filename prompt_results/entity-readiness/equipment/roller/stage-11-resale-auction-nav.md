# Stage 11 — Resale, auction and NAV

Stage verdict: **Partially functional**. Evidence class: **source-verified**.

Private sale and auction both consume the persisted condition/hours basis, apply the published fees and post cash once; NAV counts the remaining asset or the sale proceeds, never both. The stage is downgraded only by R-02: a leased roller is not flagged, so the `LEASED_MACHINE` auction guard is dead for lease-acquired rollers (their zero value basis still prevents a cash mint).

## Evidence matrix

| Claim | Class | Source symbol / file:line | Gate |
|---|---|---|---|
| `resaleValueAtCondition` prices from full-condition basis and condition | source-verified | `src/farmbench/engine/machinery.ts:255-315` | Effective |
| Auction gross: book × condition × hours × age × ±10% noise | source-verified | `machinery.ts:1195-1248` | Effective |
| 3% commission + 15000¢ transport | source-verified | `machinery.ts:1107-1115,1300-1319` | Effective, Settled |
| 4%/yr depreciation with 0.4 floor | source-verified | `machinery.ts:1121-1128,1226-1229` | Effective |
| Relist 7500¢ on failed reserve | source-verified | `machinery.ts:1115`; `src/farmbench/tools/registry/machinery-auction.ts` (relist entry) | Effective |
| All outlets consume same condition truth | source-verified | `machinery.ts:550-556`; `machinery-auction.ts:179-198` | Effective |
| Cash + inventory post exactly once via `postLedgerEntry`/`applyEffects` | source-verified | `machinery.ts:559-610`; `machinery-auction.ts:199-260` | Settled |
| `scoreFarmRun` counts asset or proceeds, not both | source-verified | `src/farmbench/engine/scoring.ts:461-463,813` | Settled |
| Leased machine auction guard dead | source-verified | `machinery-auction.ts:44-50`; `machinery.ts:785-811` | Effective (R-02) |

## Full trace

- **Public tool / action + exact schema:** `sell_machine`, `list_machine_auction`, `settle_machine_auction`, `relist_machine_auction` (domain `machinery`, generated schemas admitting `machineId`, `reservePriceCents`, `listingId`, `dry_run`); aliases `machine_id` normalized.
- **Registration / availability predicate:** `machinery.ts:511`, `machinery-auction.ts:25`; no availability predicate; `MACHINE_IN_USE` and lien guards at `machinery.ts:526-547`, `machinery-auction.ts:51-53,158-173`.
- **Handler:** `sell_machine.invoke` `machinery.ts:517-630`; `list_machine_auction` `machinery-auction.ts:35`; `settle_machine_auction` `machinery-auction.ts:121`; `auctionHammerWithReserve` `machinery.ts:1271`.
- **Engine mutation:** `sellMachine` removes the asset with `cashAlreadyPosted: true` `equipment-acquisition.ts:47-68`; auction settlement updates listing status and removes machine on sale.
- **Scheduler / Night caller:** none; disposal is synchronous at the tool boundary.
- **Persisted state + invariants:** `machineAuctions` listing statuses, machine removal, ledger cash/equipment balance `invariants.ts:89`; machine ID uniqueness `invariants.ts:795`.
- **Observation / alert:** `get_machinery_status` reports `resaleValueCents`, `fullConditionValueCents`, `bookValueCents`, `saleQuoteCents`, `conditionAtResaleCents`, `estimatedAgeYears` `machinery.ts:291-299`.
- **Ledger / NAV settlement:** sale posts `cash` debit, `equipment` credit, and gain/loss balancing entries `machinery.ts:559-606`; NAV machinery bucket `scoring.ts:461`; forced-liquidation haircut 0.75 `scoring.ts:658`.
- **Exact source symbols:** `machineSaleQuoteCents` `machinery.ts:1151`; `auctionRealisedGrossCents` `machinery.ts:1195`; `auctionSettlement` `machinery.ts:1300`; `resaleValueAtCondition` `machinery.ts:266`; `sellMachine` `equipment-acquisition.ts:47`; `scoreFarmRun` `scoring.ts:813`.

## Result

Disposal economics and NAV are consistent. The only stage-level defect is the lease-flag omission (R-02), which lets a leased roller be listed for auction even though the guard exists.
