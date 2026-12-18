# Stage 7 — Profit (costs, premium cash, blocked sales, terminal NAV)

**Stage verdict: technical support partially functional; economic viability not verifiable from source.** Every cost and premium leg is a real posted entry with a published ceiling, but no fixed-seed run was executed (tests and live providers are forbidden for this audit), so neither seed-1 nor generic reference profitability is claimed for this persona.

## Evidence matrix

| Requirement | Evidence (exact source) | Class |
|---|---|---|
| Public tools / actions | Full loop: `get_welfare_report`, `husbandry_task`, `manage_workforce`, `create_housing`/`move_herd`/`graze_paddock`, `manage_livestock`, `sell_product`, `send_to_processing`, `cull_livestock`, `get_nav_breakdown` (`observability.ts` order 6.6), `get_upcoming_obligations`. | source-verified |
| Handler / engine | `care.ts#CARE_TASK_SPECS`, `#creditCareReserves`; `animal-care.ts#payCost`; `livestock-welfare.ts#welfarePremiumMultiplier`; `livestock-sale-gate.ts#livestockSaleGate`; `livestock-processing.ts#processorTransportSettlement`; `market-system.ts#settleDueProcessing`. | source-verified |
| Scheduler / Night caller | `labor-system.ts#advanceLabourNight` (standing duties), `livestock-tick.ts#advanceHerdForTick` (mortality, dystocia, overstocking), `market-system.ts` Night settlement, `finance-system.ts#createFinanceSystem` ordered passes. | source-verified |
| Persisted state & invariants | ledger journal (`POST-` monotonic sequence), `finance.cashCents` derived from `accountBalanceCents`, `state.inventory`, `herd.head`/`valueCents`, `state.scheduled`, `extendedSystems` seams. `invariants.ts#assertStateInvariants` line 127; cash/ledger parity at lines 247 and 1235; `assertLedgerBalanced` at 1234; unique herd ids at 1379. | source-verified |
| Observation / alert | `get_nav_breakdown`, `get_observation` payable/cash-runway view, `get_upcoming_obligations`, `herdDecisionProjection`, notice/deadline walls (`observe-alerts.ts#namedDeadlines` line 590, `#noticeEnablingTool` line 4564). | source-verified |
| Ledger / NAV / scoring | `ledger.ts#postLedgerEntry`; `scoring.ts#computeNav` (1032) with buckets `livestock`, `inventory`, `receivables`, `cash` and holding/forced-liquidation haircut tables (`scoring.ts` lines 1059/1091); `bankruptcyReason`; terminal settlement payout. | source-verified |

## Cost side (source-verified schedule)

| Cost | Amount / authority | Source |
|---|---|---|
| Feed | inventory-backed; consumes kg ration lot `valueCents` proportionally, posts `feed` debit / `inventory` credit | `care.ts#creditCareReserves` lines 653–702 |
| Water | capped at one day's need (1.5× drought), gated by a working `water_system` | `animal-care.ts` lines 404–442; `care.ts` lines 634–651 |
| Bedding / clean / inspect | 0 direct cash, but bind crew hours (0.5/1/0.25 h) and can require a specialty/available hand | `care.ts#CARE_TASK_SPECS`; `animal-care.ts` lines 443–524 |
| Vaccinate / deworm / foot trim / shear / vet / dispose / pen_cleaning | 5,000 / 1,500 / 3,000 / 2,000 / 15,000 / 2,500 / 1,200 cents (+ wages where `wageAccount`) | `care.ts#CARE_TASK_SPECS` lines 54–162 |
| Routine procedures | `procedure.costCents × head`, plus a half-cost complication with withdrawal | `routine-husbandry.ts#applyRoutineProcedure` lines 266–294 |
| Assisted birth / vet call / pregnancy check | catalog fees posted `veterinary`/`cash` | `registry-livestock-husbandry.ts` lines 825–876; `livestock-systems.md#Routine procedures` |
| Housing / paddock | build/establish prices from catalog/state; caller price keys ignored | `tools/registry/housing.ts` entries 81.3/81.75; `engine/infrastructure-*` |
| Transport | never a separate cash debit; enters price via `transportWelfare.payoutMultiplier` (careful ≤ +2%, poor ≤ −10% plus shrink/mortality and a possible violation) | `livestock-welfare.ts#transportWelfare` lines 328–373 |

## Premium side (source-verified ceilings)

- `welfarePremiumMultiplier` pays **0** premium below score 65; from 65 to 100 it pays `1 + (score-65)/35 * 0.08`, i.e. **+4.6% at the top band boundary (85)** and **at most +8% at score 100**. (`livestock-welfare.ts` lines 24, 27, 74–90.) A welfare-certified seller's entire price edge is this bounded multiplier; feed-range egg premium (1.12) and certification premium are separate authorities.
- Every premium stage reads persisted state: herd score from `herdWelfare`, procedure history from `herd.procedures` via `procedureSaleMultiplier`, processor standing from `getBuyerStanding`, certification from `resolveCertificationSale`. No caller label raises any of them (source-verified across stages 5–6).
- **Blocked sales pay zero.** A gate refusal returns before any ledger/head mutation (`sellLivestock`, auction, cull, processor, product sale). A processor delivery below the 50 floor returns `DELIVERY_REJECTED` with `payoutMultiplier`/`effectiveHead` zero (`livestock-processing.ts#processorTransportSettlement` lines 1147–1151; `markets.ts` lines 1812–1825). Mortality from poor transport removes head and writes off book value (`registry-livestock.ts` lines 2950–2963).

## Repeatability, year boundary, durability (source-verified static support)

- **Second cycle:** the annual wool clip is once per `yearIndex` (`animal-enterprises.ts#applyWoolClip` line 2026); certification premium is prorated once per year (`certifications.ts` with `lastPatronageYearIndex`-style once keys); care claims dedupe per tick and per day (`care.ts#478`, `#498`); production/paddock seams are bounded so they cannot grow unbounded across cycles.
- **Year boundary:** `processorPickupFromSale` computes `dueYearIndex = yearIndex + floor((requested-1)/365)` and `dueDay = ((requested-1)%365)+1` (`livestock-processing.ts` lines 502–519), so a day-360 pickup due in the next year is settled by `settleDueProcessing` using the persisted due-year ordinal (market-system.ts lines 1126–1129). `advancePaddocksNight` and the livestock Night tick carry herd/paddock state across the boundary.
- **Snapshots/invariants:** `postLedgerEntry` uses monotonic `POST-` ids that survive replay/rollback; `assertStateInvariants` enforces `accountBalanceCents(ledger,'cash') === finance.cashCents` (lines 247, 1235), finite bounds, unique herd ids and canonical references. NAV reads the same journal (`scoring.ts#computeNav`), so care/premium postings appear once in the terminal holding and forced-liquidation bases.
- **Guard paths fail safely:** unknown herd/product, insufficient inventory/cash, capacity full, fee shortage and gate refusals all return a named code with no mutation. A recovery path is published (`livestockSaleEnablingTool`, `noticeEnablingTool`, `namedDeadlines`).

## Economic result

**Not verifiable (source-only).** The source proves: (a) the premium is real, state-derived and capped at +8%; (b) care, housing, training, transport, disposal and treatment costs are real, balanced ledger postings; (c) blocked sales and mortality are real value losses; (d) ledger/NAV persist across tick, phase and year. It does **not** prove that the sum of premium cash minus those costs is positive for a fixed-seed 365-day run. Two reasons a source-only verdict cannot assert profitability:

1. No dispatcher probe was run (operator forbids tests and live model calls); deterministic seed-dependent outcomes (disease draws, auction bids, weather, calving) cannot be evaluated statically.
2. `CHANGELOG.md` and the reference-year artifacts are dated, committed evidence: they mention profitability flags and seed conditions changing across waves (for example, "seed 1 of the scripted reference is now unprofitable"). Those are historical/committed-artifact claims, not proof of this persona's current economics.

A profitability verdict requires an authorized fixed-seed `invokeTool`/dispatcher probe (skipped here) and a persona-specific care-and-sale cycle ledger reconciliation, reported separately from technical support.

## Stage findings

- No new profit-stage defect. WP-09 (High) materially affects the *claimed* cost side of the care→premium loop, and WP-11 (Medium) affects a fine leg; both are cross-stage and recorded in `findings-and-fixes.md`.
