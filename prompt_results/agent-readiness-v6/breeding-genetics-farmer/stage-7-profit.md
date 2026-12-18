# Stage 7 — Profit (costs, calf crop, genetic value, cash and NAV within 365 days)

**Stage verdict:** Not verifiable (no runtime probe). Source shows genuine cost posts and several genuine value paths, but also two source-derived barriers: the AI method/sire are not expressible through the exported schema (BG-C1), and calf-crop value does not settle into NAV for a purchased breedable herd (BG-H4). Neither seed-1 nor generic reference profitability establishes this persona's viability; no probe was run. Evidence: source-verified for mechanics; no runtime-probed claims.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Partial | All cost-bearing tools exist (`schedule_sync_protocol`, `transfer_embryo`, `manage_livestock action=breed/pregnancy_check/parturition`, `cull_livestock`, `manage_livestock action=auction`), but the AI branch of `breed` is not expressible in `manage_livestock`'s exported schema. **source-verified + committed-artifact** |
| Reachable | Partial | A breedable herd must be bought (opening is layer-only); `buy_livestock` is available and creates `replacement` genetics records with catalog dam EPDs (`registry-livestock-sales.ts#buyLivestock` 2287–2324). **source-verified** |
| Executed | Pass | Costs post through `postLedgerEntry` with vet debit/cash credit and cash re-derived from ledger (`advanced-reproduction.ts#pay` 137–155; `registry-livestock-husbandry.ts` 461–477, 730–738). **source-verified** |
| Effective | Partial | Real value paths exist: dairy peak yield from active EPDs (`livestock-tick.ts#dairyPeakYieldKgForHerd` at 1600), auction per-head genetics adjustment (`registry-livestock-depth.ts#auctionBookValueCentsPerHead` 167), NAV head-ratio for opening herds (`zone-observability.ts#livestockNavValueCents` 321–362). Dead path: live per-head growth never receives EPDs (BG-H2). **source-verified** |
| Observable/recoverable | Pass | `get_nav_breakdown`, `get_cull_quote`, `get_auction_quote`, `get_advanced_reproduction_status` expose costs/values; alerts name enabling tools. **source-verified** |
| Settled/durable | Partial | Cash/ledger balance each call; `assertStateInvariants` at tick and dispatcher commit. But calving adds `head` without `valueCents` and NAV falls back to raw value for herds absent from the opening snapshot. **source-verified** → BG-H4 |
| Repeatable/economical | Not verified | No 365-day fixed-seed run; no persona profitability evidence. Timing arithmetic: cow 283 d, ewe 147 d, so at least one calving per bred female is reachable inside 365 d from a day-1 service; sync AI adds 7–14 d. |
| Settles inside 365 d | Partial (source arithmetic) | Dairy EPD yield and auction adjustment settle at each tick/trade; calf crop can be sold/weaned in-season; but the primary purchase-herd NAV gain is broken, and a 250,000-cent embryo transfer at 0.5 success needs a large realized premium to break even. |

## Complete trace

- **Public tool / action:** sync (26,000/26k–38k cents), embryo transfer (250,000 c, 0.5), AI service (1,500–6,000 c per tier), pregnancy check (1,500 c), assisted birth fees, cull/auction/processing proceeds.
- **Registration / availability:** as stages 3–5.
- **Handler / engine mutation:** cost helpers `advanced-reproduction.ts#scheduleSyncProtocol` (204–209 pay), `#transferEmbryo` (422–427 pay), `registry-livestock-husbandry.ts` AI fee (461–473), `livestock-ration.ts#SEMEN_FEES_CENTS`/`#nitrogenServiceFee` (518–522, 568–577).
- **Scheduler / Night caller:** `advanceReproductionNight` resolves timed AI (no service fee at Night; the cost is booked at scheduling); `advanceHerdGestation` advances gestation and adds head; `updateLivestock` produces milk using `dairyPeakYieldKgForHerd`. **source-verified**
- **Persisted state / invariants:** `herd.breeding`, `herd.breedingInputs`, `state.genetics.records`, `finance.cashCents`, ledger, `state.scheduled` (forecastOnly rows), `state.inventory` (weaned premium lots). **source-verified**
- **Observation / alert:** `get_nav_breakdown` reconciles buckets; `get_herd_status` shows breeding/calving due; `advancedReproductionAlerts` shows pending AI. **source-verified**
- **Ledger / NAV settlement:** `scoreFarmRun`/`computeDetailedNav` (`scoring.ts`), `livestockNavValueCents` (documented in `lat.md/scoring.md#Single-authority valuation adjustments`), `terminalSettlementPosting` only on forced basis. Weaned premium travels through `livestock-value.ts#weanedPremiumCentsFromLot`. **source-verified / documented**
- **Evidence class:** source-verified for all mechanics; **no runtime-probed evidence**.

## One-year vs multi-year

- **One-year:** possible value realizations are dairy milk EPD uplift (immediate, per tick), auction genetics premium (at sale), cull/weaned-calf proceeds, and head-ratio NAV for herds present at opening. Against that: protocol/transfer/AI/vet fees are immediate cash outflows; embryo transfer at 250,000 c with 0.5 success has a high break-even bar; and the purchased breeding herd's calf crop does not raise NAV (BG-H4).
- **Multi-year:** pedigree depth 4 and retained genetics records would let inbreeding and EPD merit compound across cohorts, but `selectMatings` is advisory-only and growth EPDs never reach live weight, so the compounding channel is largely unrealized in the current engine.
- **Conclusion:** technical support for the persona loop is partial; economic viability is not established and is materially undermined by BG-C1, BG-H2 and BG-H4. A fixed-seed 365-day persona counterfactual would be required to make any profitability claim; it was not run.
