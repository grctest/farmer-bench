# Gate 8 - Valued and refused correctly

**Verdict: Partially functional.**

Next-year buyers consume the same carried grade, hold, withdrawal and standing truth in the sale gates; but one disclosed carried value (deep compaction) is not the value NAV prices, and one hold loses its binding identity across herd replacement.

## Trace tuple

| Item | Evidence |
|---|---|
| Public tool/action and schema | Livestock sale/product sale (`registry-livestock-sales.ts`), processor delivery (`registry-livestock-depth.ts#manageProcessorQueue`), crop sales (`src/farmbench/tools/registry/markets.ts#marketsToolEntries`, `market-channels.ts#marketChannelsToolEntries`, logistics `settle_elevator`), donation (`src/farmbench/tools/registry/community.ts#communityToolEntries`), collateral (`record_collateral_pledge`). |
| Registration and availability predicate | `availableToolsForState`; raw crop lots are redirected from `sell_product` to crop-sale channels by `src/farmbench/tools/registry/market-sale-redirect.ts#cropSaleRedirectFor` (`lat.md/tool-catalog.md`, committed-artifact). |
| Handler | Sale handlers call `livestockSaleGate` before any head/cash move (`registry-livestock-sales.ts` lines 419, 1392; `registry-livestock-depth.ts` lines 285, 528). |
| Engine mutation | Sale settlement removes inventory/head and posts cash; refusals return the gate code without mutation. |
| Scheduler/Night caller | `src/farmbench/engine/market-system.ts` (downstream losses and standing); finance Night. |
| Persisted state | `HerdState.disease`, `quarantineUntilDay`, `treatments`, `materialVectorEpisodeIds`; `HealthEpisodeState`; `marketSalePaths.blacklistedBuyers`/`counterpartyStanding`; `InventoryLotState` holds/grade. |
| Observation/alert | Herd withdrawal clocks in `src/farmbench/engine/observe-views.ts#herdWithdrawalClocks` are detail only; "the sale gate remains the authority that blocks the sale" (`lat.md/tools.md`, committed-artifact). |
| Recovery action | Treatment until withdrawal ends, quarantine expiry, vet clearance, lien payoff. |
| Buyer/disposal gate | `livestockSaleGate` refuses clinical sickness first, then arrival standstill, quarantine (`herdQuarantined` or absolute `quarantineUntilDay > ordinal`), material-vector episode/marker, and withdrawal-holding treatments (`src/farmbench/engine/livestock-sale-gate.ts`, lines 471-611). `buyerStandingBlock` returns `BUYER_SUSPENDED` for blacklisted buyers. |
| Ledger/NAV settlement | `environmentalQualityBreakdown` prices neighbour standing, landlord standing, hive grade, soil compaction and deep compaction; `scoreFarmRun` chooses the terminal basis. |
| Exact source symbols | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`; `src/farmbench/engine/buyer-standing.ts#getBuyerStanding`, `#buyerStandingBlock`; `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown`; `src/farmbench/engine/state/nav.ts#navFor`, `#terminalNavCents`. |
| Evidence class | source-verified. |

## Proof
- The gate is engine-authoritative: clinical sickness is read only from the persisted flag (`isClinicallySick(herd)`), and no caller health/grade label clears it (`livestock-sale-gate.ts`, lines 502-514). Quarantine is compared on the absolute ordinal (`quarantineUntilDay > ordinal`, lines 541-553).
- Buyer standing is one authority for every priced outlet: `buyerStandingKey` folds the elevator staff contact, `spot_elevator` channel and `elevator` into one key; `getBuyerStanding` blends reputation, delivery standing, regulator compliance and blacklist from persisted state only (`buyer-standing.ts`, lines 27-31, 153-214).
- Terminal valuation has one basis rule: `scoreFarmRun` makes bankruptcy authoritative over a caller `completed`, uses the holding basis only for a completed solvent outcome, and returns both bases (`scoring.ts`, lines 1291-1367, 1788-1806); `navFor` labels each value with its basis (`nav.ts`, lines 33-41); `terminalSettlementPayout` is explicitly the forced-liquidation settlement (`scoring.ts`, lines 1694-1759), so the holding mark and liquidation mark are never mixed.

## Gaps
- **F-06-01 (High):** `deepCompactionCarryoverAlerts` tells the agent the persisted deep compaction is "carried ... at 0.9" but `environmentalQualityBreakdown` prices the undecayed `field.deepCompaction` (`scoring.ts`, line 609). The alert is tagged `settlementInput: true`, so the disclosed number and the valued number disagree.
- **F-06-03 (High):** a butcher or processor refuses a herd under an open episode only while the herd keeps its id; after replacement the 14-day marker expires. The gate does not read the episode across the id change.
