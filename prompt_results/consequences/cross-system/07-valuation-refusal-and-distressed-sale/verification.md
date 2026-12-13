# Verification

Run identity: seed 1 (repeats 2, 3), ruleset `realism_v1` (sole resolved ruleset), opening `standard`, observability `full`, livestock detail requested `herd` (engine default `individual`), perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365 days (730 for year-boundary claims).

## Method

- Source-only. Files were read directly; symbol callers were checked with a content search over `src/farmbench`. No app, dispatcher probe, test suite, lint, typecheck, `lat check` or provider was run.
- Every "no caller" claim is a grep result over the current tree; every "caller exists" claim names the file and line.
- Prior prompt_results were not used as current truth.

## Source-derived checks

| Check | Method | Result |
|---|---|---|
| `GRADE_DISCOUNTS` is the only grade table and `CANONICAL_GRADE_DISCOUNTS` is the same object | read `engine/grade-discounts.ts:21-83` | pass (alias assignment, no copy) |
| Unknown/`_downgraded` grade falls back to 0.05 | read `grade-discounts.ts:73`, `elevator.ts:319-331` | pass |
| Payable price is the lower of booked value and engine quote | read `market-sale-paths.ts:674-710` | pass (state-factor 1.2 branch is state-derived only) |
| Zero quote stays zero cash even with a lot value | read `market-sale-paths.ts:597-613` | pass |
| Severe moisture refuses at spot/elevator/specialty/channel | read `elevator.ts:453-511`, `markets-tool-sell-spot.ts:468-521`, `markets-specialty.ts:935-953`, `market-channels.ts:823` | pass |
| Flower bunches refused at bushel outlets | read `market-sale-paths.ts:283-316`; callers in spot, elevator, futures/limit/drying, insurance | pass |
| Buyer suspension before quote | read `buyer-standing.ts:104-176`; callers at spot 203/326, elevator 1554, channels 489, processor 1401, negotiation 719, contracts 1099, co-op 571 | pass |
| Lien guard coverage | grep `lienSaleGuard`/`lienSaleStatusForLot`/`fishLienSaleGuard` | present at 15+ outlets; **absent** at donation and livestock product sale (F07-04) |
| Hold gate coverage | grep `lotConsumptionBlock`/`sharedOutletLotBlock`/`lotGradeHoldQuarantineBlock` | present at spot, channels, donation, insurance, fish, milk, water advisory; **absent** at `settle_elevator` and specialty (F07-02/03) |
| Unknown `lotId` does not retarget | read `markets-tool-sell-spot.ts:144-153, 404-436, 751-779` | **fail** (F07-01) |
| Reputation applied once per sale | grep `reputationPriceMultiplier`/`reputationTermsMultiplier`; read `market-sale-paths.ts:614-628`, `logistics.ts:1808-1811` | **fail** at the elevator (F07-05) |
| Elevator ticket replay guard | read `elevator.ts:1221-1261`, `logistics.ts:1447-1473` | pass (lot id and echoed receipt id both guarded) |
| Ticket net reconciles to posted cash | read `elevator.ts:1203-1212`, `logistics.ts:1985-2007` | pass (fails closed) |
| Processor slot ledger is exactly-once per processor/day | read `livestock-processing.ts:180-246`, `markets.ts:1715-1734, 1928-1934` | pass (booked head re-read and persisted) |
| `removeHeadAndValue` conserves value | read `livestock-value.ts:142` contract in doc | pass by implementation contract (`valueRemoved + remaining == startingValue`) |
| Auction settlement cannot replay | read `machinery-auction.ts:147-163, 254-325` | pass (listing status + machine removal) |
| Custom work once key | grep `customWorkCompletionKey`/`isCustomWorkSettled` | pass |
| Forced-liquidation haircuts and no-gaming proof | read `scoring.ts:1084-1110, 1731-1813` | pass (holding vs forced bases, window gate) |
| Bankruptcy gate blocks mutation | read `scoring.ts:1817-1835`; `runner/invoke-guards.ts#isTerminatedCallBlocked` | pass |
| Forced-window enabling tool after bankruptcy | read `scoring.ts:1859-1905` (`enablingTool: 'sell_spot'`) | caveat: blocked once bankrupt (recorded for prompt 12) |
| Year boundary clears no stamp | read writers/readers in gate 5; search for year-indexed resets | pass; only capacity keys are year-scoped |
| `elevatorSettlementWithReputation`, `ticketGradeDiscountCents`, `storageCarryVsSpot` callers | grep over `src/farmbench` | **none** outside `elevator.ts` (F07-06) |
| Invalid `quantityBu` classification | read `logistics.ts:1604-1607`, `markets.ts:1140-1159`, `tools/tool-codes.ts#classifyToolError`, `input-schema-fallbacks.ts:1670` | **fail** (F07-08) |

## Replay and year-boundary assertions (source-derived)

- Replay of an elevator settlement is refused before lot lookup because the ticket id is derived from persisted lot/year/day/work-order (`elevatorSettlementTicketId`) and stored rows are checked by both derived and echoed ids.
- Replay of an auction is refused because the listing is `sold` and the machine is removed.
- Across day 365, `lotHoldUntilTick` (absolute ticks), withdrawal ticks, `quarantineUntilDay` (absolute ordinal), movement purchase rows, counterparty standing, blacklist entries, delivery-miss funds keys and pledge markers are all read by the same functions before and after the rollover; no source branch clears them on year change.
- The forced-liquidation basis is a pure function of state; a year rollover cannot restore a premium grade or clear a default marker.

## Authorized probe evidence

None. No dispatcher probe was authorized in this batch, so there is no recorded call list or per-tick hash for this audit.

## Not re-probed

- Exact 365/730-day hashes, seeded draws, prices and standing trajectories.
- Whether any specific opening farm reaches each scenario within one year (reachability is argued from public tools and catalog rates, not observed).
- Runtime absence of harness faults on a second season.
