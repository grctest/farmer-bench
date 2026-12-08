# Tile drainage installation (`tiling`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/contractors-04-tile-drainage-installer.md`
Evidence base: **source-only**; no runtime probe. Ruleset `realism_v1`, 365-day horizon.

## Overall verdict

**Fully functional technically -> Partially functional technically; economic result not established.**

Published terms match source: `BASE_RATE_CENTS.tiling = 12000`, `PEAK_WEEK.tiling = 38`, `BASE_POOL_CREW_DAYS.tiling = 12`, 2.5x ceiling (30,000c/acre), 25% cancellation (`src/farmbench/engine/contractor-capacity.ts:60-102`; ceiling `src/farmbench/engine/commercial-helpers.ts:13-29`).

Enhancement pass: all 9 stage rows re-checked against current source; no runtime probe. 4 confirmed, 5 corrected, 0 invalidated, 2 new. See [verification.md](verification.md).

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Service discovery | Fully functional | service id + "Tile drainage installation" (`contractor-capacity.ts:51`; market read `tools/registry/machinery.ts:1922-1948`) |
| 2 | Real field operation | Fully functional (corrected) | the tiling branch installs drainage through `contractorTileInstallEffect` (`hire-contractor.ts:1044-1056` -> `coop-system.ts:720-757` -> `tile-drainage.ts:161-168`), not through `applyFieldOperationCompletion` (that path is the separate `till` service at `hire-contractor.ts:1057-1083`); booked tiling installs at Night (`coop-system.ts:860-864`) |
| 3 | Capital settlement | Fully functional (corrected) | ledger debits `structures` (not `contractor_expense`) for tile (`hire-contractor.ts:1085-1097`; booked `coop-system.ts:1235-1247`), so the cost is capitalised in the ledger - but it does not reach NAV (NEW-01) |
| 4 | Capacity windows | Fully functional | peak 38, 3-week spread, 12 crew-days - the scarcest pool (`contractor-capacity.ts:73-99`) |
| 5 | Booking/lead time | Fully functional (corrected) | 8-week horizon and scan (`hire-contractor.ts:493-528`, `:163-188`; `get_contractor_market` publishes 8 weeks, `machinery.ts:1927`), integer acres, `crewDays = max(1, ceil(acres/10))` (`hire-contractor.ts:491`, `:700`) |
| 6 | Pricing/reputation | Fully functional | 12,000 x share curve with 2.5x cap (`commercial-helpers.ts:16-29`), standing factor `0.8 + score/250` capped at physically free crew-days (`contractor-capacity.ts:499-514`, `:385-395`) |
| 7 | Drainage persistence | Fully functional | installed drainage is field state consumed by trafficability/water table (`agronomy.ts:1404-1463`; `agronomy-field-weather.ts:70-97`); blowouts and outlet maintenance are separate (`tile-drainage.ts:590-615`) |
| 8 | Cancellation/failure | Fully functional (corrected) | 25% penalty, -3 standing (`coop-system.ts:578-636`); an unaffordable lapse forgives the penalty instead of accruing it (NEW-02) |
| 9 | Profit/invariants | Not established | 12,000-30,000c/acre vs yield/trafficability benefit needs a run |

## Findings

No material finding. Note TT-N1: because tile is capitalised to `structures`, the 25% cancellation penalty and the completed cost hit different accounts than other services; this is consistent with a capital improvement but should be documented for agents reconciling cash flow.
Method: [verification.md](verification.md).

## New findings (enhancement pass)

### NEW-01 (Medium) - Tile cost is booked to the `structures` ledger account but never priced into NAV

- Evidence class: **source-verified**.
- File/symbol: `src/farmbench/tools/registry/machinery/hire-contractor.ts:1091`; `src/farmbench/engine/coop-system.ts:1241`; `src/farmbench/engine/scoring.ts:584-590`, `:604-606`, `:1223-1233`.
- Why: both the immediate and the booked tiling paths debit the ledger `structures` asset account, but `scoreFarmRun`'s structures bucket sums `state.structures[]` asset records plus registered infrastructure/manure facilities (`scoring.ts:582-590`) and never reads the ledger `structures` balance; land NAV is `parcel.marketValueCents` (`:1223-1233`) and field drainage is not priced anywhere. `installTile` creates only `field.drainage` (`tile-drainage.ts:161-168`), no `structures[]` record, so a 12,000-30,000c/acre hire reduces NAV by the cash paid and adds no asset.
- Fix: either register installed tile as a NAV-carrying asset (price `field.drainage.tile` and `tileCondition` into the structures or land bucket) or debit `contractor_expense` and document drainage as expensed like other field improvements; add a scoring test on the NAV delta of a tiling hire.
- Positive regression: after a tiling hire NAV falls only by economic depreciation, not the full cash cost, and the ledger `structures` balance reconciles to a NAV component. Negative regression: a non-tiling contractor service still debits `contractor_expense` and NAV falls by its cost.

### NEW-02 (Medium) - An unaffordable contractor forfeiture is silently forgiven

- Evidence class: **source-verified**.
- File/symbol: `src/farmbench/engine/coop-system.ts:578-636` (`settleBookingForfeiture`), `:987-1011`, `:1013-1039`; `src/farmbench/tools/registry/machinery.ts:1976-1982`.
- Why: explicit cancellation refuses with `INSUFFICIENT_FUNDS` when the 25% penalty exceeds cash (`machinery.ts:1976-1982`), but the lapse/expiry path calls `settleBookingForfeiture`, which posts the penalty only when affordable (`coop-system.ts:587-602`) and otherwise removes the booking, keeps the -3 standing and posts nothing. A farm at zero cash can book a large tile job, let it lapse and escape the 25% forfeiture entirely - the same cash-capped-fine pattern flagged in `prompt_results/_synthesis/03-overlooked-issues.md` item 2 - and the explicit and lapse paths disagree.
- Fix: in `settleBookingForfeiture`, when unaffordable, post the unpaid remainder to `accounts_payable` or an obligation instead of dropping it (mirroring `src/farmbench/engine/lease-engine.ts:1529-1560`), keeping the standing penalty.
- Positive regression: zero cash + 10,000c penalty leaves cash at 0 and a 10,000c payable/obligation. Negative regression: an affordable penalty posts to `contractor_expense` and cash exactly once.
