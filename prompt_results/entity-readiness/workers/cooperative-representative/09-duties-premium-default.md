# Stage 9 — Specific duties: grain delivery, premium and default

**Verdict:** Partially functional · **Evidence class:** source-verified · **Runtime probe:** not performed

## Scope

Verify the co-op channel enforces a real delivery obligation with a premium above spot, a shortfall/missed delivery triggers a default path with a published penalty, and the premium is paid only on conforming grain; each duty persists state, is observable, and settles inventory and cash correctly.

## Evidence matrix

| Duty | Public tool / action | Registration / schema | Handler | Engine mutation | Night / scheduler | Persisted state / invariants | Observation / alert | Ledger / NAV / scoring | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Premium delivery | `deliver_to_coop` | phase `M/A/E`, `acceptsDryRun` | quote × (1 + 2%) when standing band ≥ friendly (`registry/community.ts:711-724`) | inventory consumed; `sellSpotLot` | - | `deliveredBushels`; standing stores | response `premiumPct`, `premiumEligible` | cash | source-verified |
| Conforming only | `deliver_to_coop` | as above | shrink reduces paid bushels; severe-moisture refusal; safety gates | `paidQuantity = conformingBushels` | - | - | `ELEVATOR_REJECTED` / safety code | cash only on conforming | source-verified |
| Delivery obligation | `schedule_delivery` | phase `M/A/E` | optional booking; `deliver_to_coop` does not require it (COOP-M1) | `scheduled` delivery item | `applyDeliveryWindowMisses` | `scheduled` | `DELIVERY_WINDOW_MISSED` | `postMarketRealizedLoss` 8 c/bu | source-verified |
| Missed delivery penalty | Night | `applyDeliveryWindowMisses` (`market-system.ts:1049-1143`) | buyer = `rankedBuyerId ?? productId` → `coop_contract` | docks `counterpartyStanding[coop_contract]` | yes | delivery store only | notice | `losses`/`cash` | source-verified |
| Capital-call default | none (engine) | `applyCoopCallDefault` | **unreachable** (COOP-C1) | 5% write-down, debt key | after due sweep | `coop_call_default_cents` | `COOP_CALL_DEFAULT` | ledger | source-verified |
| Patronage | Night | `patronageNight` | day 365, 5 c/bu, 50/50 | cash + equity | yes | `patronizedBushels` | `COOP_PATRONAGE` | ledger | source-verified |

## Findings

- The 2% premium is real and above spot, paid only on conforming (shrink/grade/safety-passed) grain, and settles inventory and cash through the ledger.
- There is **no annual delivery obligation** (a contracted volume/shortfall) on the co-op channel: a member can receive the premium by delivering any amount at any time without a commitment. The only obligation is an optional delivery booking, whose miss is penalised 8 c/bu.
- **COOP-C1:** the capital-call default duty never fires.
- **COOP-L1:** reported `premiumCents` and `premiumBand` use different bases from the applied settlement.
