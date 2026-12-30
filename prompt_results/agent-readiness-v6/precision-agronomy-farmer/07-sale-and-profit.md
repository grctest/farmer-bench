# 7. Sale and profit

## Scope

Harvest and sell the resulting crop through `sell_spot`/`sell_direct`/`sign_marketing_contract`; reconcile sensor, subscription, imagery, trial, scouting and intervention costs to yield, cash, receivables, inventory and NAV; repeat a second information cycle; do not claim information spending pays without evidence.

Evidence class: **source-verified**. Runtime probe: **not performed**.

## Persona configuration

Seed `scenario-crops-only`, ruleset `standard`, opening scenario `crops-only-year`, horizon 365 days / 1,460 ticks. See [README.md](README.md).

## Evidence matrix

| Gate | Public tool / action (schema) | Registration & availability | Handler → mutation | Scheduler/Night | Persisted state & invariants | Observation / alert | Ledger / NAV | Exact symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Exposed | `sell_spot` (`markets`, phase `E`) | order 22 | validates crop/lot, bushel-only block, optional `signalRef` advice cap; elevator gates (moisture/drying/haul/standing); posts sale | delivery/haul operations | inventory decrement; `lot` consumptions | returned quote/net; advice cap | debit/credit cash, inventory, revenue | `src/farmbench/tools/registry/markets-tool-sell-spot.ts` (line 123) | source-verified |
| Exposed | `sell_direct` (`markets`, phase `M/A/E`) | order 78 | validates channel/standing/contract review; direct channel volume limits, packing labour, certification gate; caller prices ignored | none | inventory decrement | returned premium/net | cash + revenue posting | `src/farmbench/tools/registry/market-channels.ts` (line 499) | source-verified |
| Exposed | `sign_marketing_contract` (`markets`, phase `M/A/E`) | order 37 | engine-priced contract (`forward`/`deferred_pay`/`hta`/`basis`/`min_price`), rejects caller price | delivery settling | `marketingContracts` | contract terms + delivery slot | receivable/at-delivery settlement | `src/farmbench/tools/registry/markets.ts` (line 862) | source-verified |
| Reachable | harvest before sale | Harvest mints graded lots (`harvestGrade`, `drydownMoisture`, `harvestToInventory`); elevator rejects wet lots unless dried (`manage_storage` `dry_batch`) | — | harvest work order | inventory lots | `harvestSummaries` and lot moisture/grade | lot value set at reference price | `src/farmbench/engine/harvest.ts#harvestToInventory`; `crop-completion-harvest.ts` | source-verified |
| Settled | ledger postings | info purchases and sales go through `postLedgerEntry` (balanced; `onceKey` support) | — | `finance-system.ts` Night chain | ledger `postings` | — | cash, revenue, expense, receivable accounts | `src/farmbench/engine/ledger.ts#postLedgerEntry` (150) | source-verified |
| Settled | NAV & scoring | `scoreFarmRun` builds holding and forced-liquidation NAV; includes `sensorCapitalCents` (catalog cost while live) and other assets/liabilities | — | — | `FarmScoreBreakdown` | — | terminal NAV / profit identity | `src/farmbench/engine/scoring.ts#scoreFarmRun` (1408); `#sensorCapitalCents` (389) | source-verified |
| Observable | sale gates | `buyerStandingBlock`, `contractReviewBlock`, food-safety/lot refusal shared by outlets | — | — | — | specific codes + enabling tools | no cash on refusal | `compliance-trade#Shared outlet refusals` | source-verified |
| Economical | information spend vs outcome | sensor/subscription/imagery/scouting/trial costs are real debits; the only settlement coupling from fidelity is the soil-probe → `sensorIrrigationAdvice` → `schedule_irrigation` advised-mm path and weather-station → imagery noise | — | — | — | — | **no source-verifiable ROI** for most purchases | `info-sensors.ts#sensorNoiseMultiplier`; `info-subscriptions.ts#subscriptionNoiseMultiplier` | source-verified |
| Repeatable | second information cycle | new sensors per field (per scope), yearly soil tests, per-day scouting visits, re-order imagery, new trials (cap 12), subscription renewal after expiry | — | — | — | — | repeat purchases debit again | `info-economy.ts` caps and `hasActiveSubscription` | source-verified |

## Trace

- **Harvest and sale.** Agronomy harvest produces graded, moisture-adjusted lots. `sell_spot` is evening-only, rejects non-bushel/ornamental lots, enforces elevator standing and moisture, and can consume a priced `signalRef` only within `ADVICE_SALE_PRICE_CAP_BPS`; `sell_direct` enforces channel type/volume/certification; `sign_marketing_contract` prices from engine tables and rejects caller-supplied price. All three draw from the same inventory and ledger.
- **Reconciliation.** Each information purchase posts a balanced ledger pair (debit expense account, credit cash). Sensor capital is carried into NAV at catalog cost while live and drops to zero at catalogue expiry (`sensorCapitalCents`). Subscriptions are expensed at purchase (no prepaid asset), so a subscription is a full cash cost in the period. `scoreFarmRun` computes holding and forced-liquidation NAV and reconciles profit to terminal minus opening NAV.
- **Economic result.** There is no source-verifiable chain from most information spending to yield or cash:
  - `get_field_status` already discloses exact soil chemistry/water (PA6-02), so paid soil tests, moisture scouting and imagery add little.
  - Noise reductions from sensors/subscriptions never enter a settlement input (F08-02).
  - VRA plans are not consumed by `fertilise_field` (PA6-01).
  - A strip-trial variety decision cannot be reached in 365 days (F08-01).
  - The VRI 1.5× exploit (PA-03) is the only source-verifiable field-side money effect, and it is a gaming path, not information value.
- **Second cycle.** A second information cycle is mechanically repeatable (new soil test, new scouting visit, new imagery order, new trial), but its incremental value is the same non-priced, advisory benefit; the 365-day subscription term allows only one purchase per subscription, and sensor duplicates are blocked per scope until expiry.
- **Economic verdict.** **Not established.** No fixed-seed A/B run was authorized or executed; no claim is made that information spending pays. The source arithmetic shows the VRI water mint and the trial impossibility, but runtime dispatch success and persona profitability remain unprobed.

## Stage verdict

**Partially functional — technical loop exists, economic value unproven.**

- Exposed / Reachable / Executed: yes — sale outlets, ledger and NAV are live and enforce shared gates.
- Effective: sale side yes; information→yield side **not established** (and four gates fail as above).
- Observable / Recoverable: yes — sale refusals carry specific codes and enabling tools.
- Settled / Durable: yes — once-posted balanced ledger entries and NAV inclusion of sensor capital.
- Repeatable / Economical: repeatable; **economical not demonstrated**.

### Related findings

- **F08-01** (High): strip-trial decision unreachable in horizon.
- **F08-02** (High): noise not priced into settlement.
- **PA-03** (High): VRI multiplier exploit mints effective water.
- **PA6-01** (High): VRA plans not consumed.
- **PA6-02** (High): free exact soil truth.
