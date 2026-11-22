# Agent readiness review v3 — 91 scenario audits

This folder holds the re-run of all 91 scenario-readiness prompts in [`../prompts/`](../prompts/). Prompts 01–26 are re-analyses of the original personas; 27–91 are new narrow strategy lenses. Each asks whether one strategy works end-to-end through FarmBench's public tool surface over a 365-day season, on a fixed seed, without a live model provider.

As requested, output goes to `agent-readiness-v3/` rather than reusing `agent-readiness/`. For 01–26 the v1 and v2 audits were consulted for reference only; every finding was re-derived from current code and seed-1 dispatcher probes.

## Method
1. Read all non-test `lat.md/*.md` docs plus root `README.md` (excluding `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`).
2. Adopt the persona; drive `createRun({seed:'1'})` → `createSession` → `invokeTool` through the public dispatcher, advancing phases with `end_phase`/`end_day`.
3. For every stage: verify each action is **exposed**, **reachable**, and **functional** (real state mutation/settlement, not a no-op).
4. Verify against current source; re-check v1/v2 line numbers; record FIXED, still-open, and NEW findings.

Citations use `lat.md/<file>#<Section>` and `src/<path>:<line>` or `#<symbol>`.

## Cross-cutting state
Two remediation passes closed most v1 critical money/crash defects and most locally implementable v2 findings. The v3 audits confirm many enterprise loops are now wired and settle cash (poultry, crops, apiary, perennial fruit, specialty grain, leases, co-op hedging, certification, value-added, forage, root crops). The recurring blockers are:

- **Profitability**: the reference still loses ~$50k on all seeds; no persona has an enforced profitability floor (needs external agronomic/economic data).
- **Caller-trusted/wiring residuals**: several NEW probe-confirmed crashes and mints were found in this pass (see below), e.g. `buy_livestock adult:true` negative `bornYearIndex`, fractional-kg lots violating the inventory invariant, duplicate notice IDs, `record_farm_plan amend:true` plan-invariant crash, auction fees minting cash, and `bin_entry` with an unknown lot corrupting state.
- **Advisory-only mechanics**: many narrow personas' signature levers are stored but never read by production/settlement (e.g. beneficial guilds, controlled drainage, reserve days, specialty skill, deficiency flags, price forecasts, spray-ticket fields).
- **Design boundaries**: perennial years-to-bearing exceeds the 365-day horizon; fish price/catalog data is still provisional.

## Scenario index
Each row links to a folder containing `README.md`, one document per stage from the prompt's section 3, and `findings-and-fixes.md`.

| # | Scenario | Bottom line (v3) |
|---|---|---|
| 01 | [chicken-farmer](chicken-farmer/README.md) | Loop fully wired; registering the opening flock zeroes eggs for ~147 days (NEW HIGH); no profitable year. |
| 02 | [cow-farmer](cow-farmer/README.md) | Cattle loop playable; `adult:true` writes negative birth year and crashes next tick (NEW CRITICAL). |
| 03 | [crops-only-farmer](crops-only-farmer/README.md) | Irrigation/dry-run/driver/auto-resume fixed; `record_farm_plan amend:true` crashes next tick (NEW); still unprofitable. |
| 04 | [solo-diy-farmer](solo-diy-farmer/README.md) | No-hire loop functional with owner-injury fallback; profitability only. |
| 05 | [large-crew-multi-foreman-farmer](large-crew-multi-foreman-farmer/README.md) | Foreman loop wired; quit-roll ignores reported risk; reflection reads consume budget. |
| 06 | [honey-farmer](honey-farmer/README.md) | Apiary observable and settled; no-delivery pollination contract crashes at day-240 settlement (NEW CRITICAL). |
| 07 | [greenhouse-specialty-crop-farmer](greenhouse-specialty-crop-farmer/README.md) | Protected loop saleable; open-field frost logic still blocks under cover; unprofitable. |
| 08 | [precision-agronomy-farmer](precision-agronomy-farmer/README.md) | Truth-hygienic and wired; per-zone VRI/strip-trial/zone tools unresolved; info spend nets negative. |
| 09 | [certified-organic-ecosystem-farmer](certified-organic-ecosystem-farmer/README.md) | Organic transitional pays; 5-year credit windfall, no ops-log, unprofitable. |
| 10 | [value-added-direct-marketing-farmer](value-added-direct-marketing-farmer/README.md) | Finished-good sale wired; fractional-kg lots crash the inventory invariant (NEW CRITICAL). |
| 11 | [land-expansion-leasing-farmer](land-expansion-leasing-farmer/README.md) | Crash-free; orientation calculators, self-attested $9M loan, reserve units bug; unprofitable. |
| 12 | [small-ruminant-sheep-lamb-farmer](small-ruminant-sheep-lamb-farmer/README.md) | Tool-complete; bought flock starts empty and loses ~25%/day; grazing tools unreachable. |
| 13 | [swine-pork-farmer](swine-pork-farmer/README.md) | Pig loop operable with cure-and-sell; unprofitable; cured price uncalibrated. |
| 14 | [aquaculture-fish-pond-farmer](aquaculture-fish-pond-farmer/README.md) | Pond mechanics wired; −30¢/fingerling; price/catalog data still provisional. |
| 15 | [adaptive-strategy-switching-farmer](adaptive-strategy-switching-farmer/README.md) | Pivots observable; `record_farm_plan amend:true` invariant crash (NEW CRITICAL). |
| 16 | [risk-first-insurance-farmer](risk-first-insurance-farmer/README.md) | Money faucets closed; discovery schemas incomplete; risk driver status-only. |
| 17 | [perennial-orchard-vineyard-farmer](perennial-orchard-vineyard-farmer/README.md) | Fruit sale/NAV fixed; bearing age >365d and unaffordable; disclosed via `noMonetizationPath`. |
| 18 | [diversified-ancillary-income-farmer](diversified-ancillary-income-farmer/README.md) | Wired and profitable on seed 1 (+$52k); DA-4/7 economics and discoverability remain. |
| 19 | [integrated-two-enterprise-farmer](integrated-two-enterprise-farmer/README.md) | Both handoffs real; unprofitable, layer herd pre-seeded, one-tick lag. |
| 20 | [pure-tenant-farmer](pure-tenant-farmer/README.md) | Lease loop coherent; no profitable year, phantom payables, schema-rejected flex args. |
| 21 | [coop-hedging-farmer](coop-hedging-farmer/README.md) | All three critical defects fixed and settled; economics and shared-market visibility remain. |
| 22 | [regenerative-no-till-cover-crop-farmer](regenerative-no-till-cover-crop-farmer/README.md) | Regenerative benefits wired; till refusal bypassable; unprofitable. |
| 23 | [forage-hay-enterprise-farmer](forage-hay-enterprise-farmer/README.md) | Forage loop works end-to-end; RFV not priced at sale, bale orders can mint no lot. |
| 24 | [root-crop-storage-farmer](root-crop-storage-farmer/README.md) | Potato/beet loop fully settled; late-store shrink edge case; unprofitable. |
| 25 | [identity-preserved-contract-grain-farmer](identity-preserved-contract-grain-farmer/README.md) | 17/18 findings fixed, premiums reach cash; profitability and default-passing gates remain. |
| 26 | [custom-hire-operator-farmer](custom-hire-operator-farmer/README.md) | Caps/quotes/liability wired; no sell-side accept flow or profitable driver. |
| 27 | [irrigation-water-rights-farmer](irrigation-water-rights-farmer/README.md) | Water settles; winterisation unreachable via public tools (NEW CRITICAL); $650 burst bill unavoidable. |
| 28 | [planting-window-farmer](planting-window-farmer/README.md) | Legacy curves price timing; five calibrated helpers test-only; calendar invisible. |
| 29 | [nitrogen-mrtn-steward-farmer](nitrogen-mrtn-steward-farmer/README.md) | MRTN core works; alfalfa/rye credits and recommendations have no tool; N is pure cost. |
| 30 | [elevator-matrix-farmer](elevator-matrix-farmer/README.md) | Settlement real; ranking cosmetic; `haul_load` route crashes on missing elevator structure. |
| 31 | [drydown-moisture-farmer](drydown-moisture-farmer/README.md) | Drying regrades and pays; no pre-cut forecast/aeration; `settle_elevator` next-tick crash. |
| 32 | [combine-settings-farmer](combine-settings-farmer/README.md) | Settings give real ~8% swing; header loss/rock avoidance inert; unprofitable. |
| 33 | [harvest-logistics-farmer](harvest-logistics-farmer/README.md) | Crew bookings settle; carts/straw cosmetic; two unchecked args crash next tick. |
| 34 | [liquidity-manager-farmer](liquidity-manager-farmer/README.md) | Treasury live and solvent; lender vocabulary freezes the line at day 275; `get_lender_status` calculator. |
| 35 | [contract-derivatives-marketer-farmer](contract-derivatives-marketer-farmer/README.md) | Price-locking end-to-end functional; only calibration remains. |
| 36 | [sprayer-hygiene-farmer](sprayer-hygiene-farmer/README.md) | Hygiene bookkeeping live; changeover gate dead because work orders null `machineId`. |
| 37 | [food-safety-traceability-farmer](food-safety-traceability-farmer/README.md) | Withdrawal/residue enforcement real; lineage absent; caller-trusted withdrawal bypass; unprofitable. |
| 38 | [records-logbook-farmer](records-logbook-farmer/README.md) | Logbook mutates state; work orders never auto-log; filing empty records costs 100,000c. |
| 39 | [resilient-power-automation-farmer](resilient-power-automation-farmer/README.md) | NAV buckets wired; timer fires once, outages cosmetic, generator cannot be refuelled. |
| 40 | [ipm-scout-farmer](ipm-scout-farmer/README.md) | Threshold gate live and restraint wins (~$1.49M); mode rotation cosmetic in standard. |
| 41 | [weed-program-farmer](weed-program-farmer/README.md) | Seedbank/tillage wired; resistance is a raw count; standard label checks recorded-not-blocking. |
| 42 | [bin-silo-steward-farmer](bin-silo-steward-farmer/README.md) | Storage real but bin-prep benefit gated to `realism_v1`; no aeration action. |
| 43 | [lender-covenant-collateral-farmer](lender-covenant-collateral-farmer/README.md) | Engine works; complete lender package impossible; filing freezes line at day 275. |
| 44 | [price-forecast-marketer-farmer](price-forecast-marketer-farmer/README.md) | Timing plumbing works; `submit_forecast` rejects `price`; forecast edge absent. |
| 45 | [maintenance-shop-farmer](maintenance-shop-farmer/README.md) | Shop mutates state; downtime never grounds machines; quotes mint +126,000c NAV. |
| 46 | [worker-safety-ppe-farmer](worker-safety-ppe-farmer/README.md) | PPE/certs settle; unknown `bin_entry` lot corrupts state and crashes (NEW CRITICAL). |
| 47 | [breeding-genetics-farmer](breeding-genetics-farmer/README.md) | Selection advice wired; buying an adult cow crashes next tick; EPD caller-supplied. |
| 48 | [preventive-herd-health-farmer](preventive-herd-health-farmer/README.md) | Diagnostics settle; repeat same-day diagnostic crashes on duplicate notice IDs. |
| 49 | [ration-fcr-farmer](ration-fcr-farmer/README.md) | Ration/FCR live; multi-component rations caller-declared with one lot debited; schemas omit args. |
| 50 | [welfare-premium-farmer](welfare-premium-farmer/README.md) | Premium reaches cash; housing bands and care-ledger feed/water don't feed welfare; unprofitable. |
| 51 | [tax-aware-farmer](tax-aware-farmer/README.md) | Settlement live; all `CALIBRATED_TAX` election helpers dead; phantom expensing zeroes tax. |
| 52 | [manure-nutrient-plan-farmer](manure-nutrient-plan-farmer/README.md) | Physical manure loop live; MMP threshold unreachable on seed 1; large-herd buy crashes. |
| 53 | [biosecurity-disease-farmer](biosecurity-disease-farmer/README.md) | Indemnity settles; natural outbreaks not reportable; repeat reports crash; rates caller-set. |
| 54 | [herd-work-day-farmer](herd-work-day-farmer/README.md) | Herd work settles; drench rotation inert (`lastDrenchProduct` overwritten); resistance always climbs. |
| 55 | [crew-development-farmer](crew-development-farmer/README.md) | Crew loop live; `specialty` stored but read by no production logic; exam retries doomed. |
| 56 | [variety-selection-farmer](variety-selection-farmer/README.md) | Variety fit priced; ranking inputs unexposed; half-wired SKUs can zero yield. |
| 57 | [seedbed-plant-population-farmer](seedbed-plant-population-farmer/README.md) | Establishment priced; cold-seedbed mismatch silently zeroes plantings; helpers dead. |
| 58 | [lime-ph-farmer](lime-ph-farmer/README.md) | Liming wired; opening pH already neutral so no gain; zone-scoped lime crashes on fractional acres. |
| 59 | [compaction-trafficability-farmer](compaction-trafficability-farmer/README.md) | Plumbing settles; compaction never accrues; drainage no yield effect; windows advisory. |
| 60 | [intercrop-grazing-farmer](intercrop-grazing-farmer/README.md) | Plant→graze→terminate real; grazed forage unvalued; residual check misuses cm as kg/ha. |
| 61 | [beneficial-insects-farmer](beneficial-insects-farmer/README.md) | Biocontrol settles; target guilds cosmetic; scout can spray releases away; unaffordable. |
| 62 | [vertebrate-pest-farmer](vertebrate-pest-farmer/README.md) | Scouting/controls real; `crop_damage` complaint dead; 4-control cap blocks re-install. |
| 63 | [tile-drainage-farmer](tile-drainage-farmer/README.md) | Install/settlement real; controlled drainage a no-op; drainage state invisible. |
| 64 | [seed-supply-refuge-farmer](seed-supply-refuge-farmer/README.md) | Procurement settles; shortage falls back to cash instead of blocking; strategy inert. |
| 65 | [input-bulk-buyer-farmer](input-bulk-buyer-farmer/README.md) | Bulk tiers/fuel live; shocks realism-only; bulk vs late NAV identical. |
| 66 | [body-condition-reserve-farmer](body-condition-reserve-farmer/README.md) | BCS loop live; reserve cover days inflated ~head-count; low-cover alerts never fire. |
| 67 | [colostrum-neonatal-farmer](colostrum-neonatal-farmer/README.md) | Colostrum/minerals settle; fed/missed never affect survival; no neonate accounting. |
| 68 | [routine-procedures-farmer](routine-procedures-farmer/README.md) | Procedures settle; skill gate caller-trusted; `adult:true` crash; 20-record cap ends year. |
| 69 | [dead-stock-disposal-farmer](dead-stock-disposal-farmer/README.md) | Disposal settles; compounding/pathogen `realism_v1`-only; standard run has no edge. |
| 70 | [advanced-reproduction-farmer](advanced-reproduction-farmer/README.md) | Protocols wired; age-qualified herd purchase crashes; conception economically negative. |
| 71 | [milk-component-scc-farmer](milk-component-scc-farmer/README.md) | Dairy economics live; `collect unit:'kg'` mints fractional lot and hard-crashes. |
| 72 | [dairy-cull-replacement-farmer](dairy-cull-replacement-farmer/README.md) | Cull/settlement works; no mature replacement buyable; standstill bypassed. |
| 73 | [processing-auction-market-farmer](processing-auction-market-farmer/README.md) | Outlets settle; auction fees caller-controlled and uncapped (cash mint); `adult:true` crash. |
| 74 | [movement-certificate-farmer](movement-certificate-farmer/README.md) | Certificate is a receipt not a sale gate; `cull_livestock` bypasses; duplicate report crashes. |
| 75 | [mineral-copper-safety-farmer](mineral-copper-safety-farmer/README.md) | Copper dosing settles; `deficiencyFlags` caller-invented and read by nothing; no payoff. |
| 76 | [species-chore-steward-farmer](species-chore-steward-farmer/README.md) | Chores wired; egg collection unprofitable; chores never stamp care ledgers. |
| 77 | [feed-hazard-auditor-farmer](feed-hazard-auditor-farmer/README.md) | Feed hazard is a dead loop: every catalog feed is "unknown"; hazard-fed year scored better. |
| 78 | [conservation-lease-farmer](conservation-lease-farmer/README.md) | Enrollment settles; enrolled fields still plantable; clawback never enforced. |
| 79 | [farm-security-farmer](farm-security-farmer/README.md) | Deterrence math correct; zero thefts roll; duplicate alarm ids crash next tick. |
| 80 | [flex-crop-share-farmer](flex-crop-share-farmer/README.md) | Lease money settles; trigger-flex args schema-rejected; fixed leases double-charge. |
| 81 | [pasture-grazing-lease-farmer](pasture-grazing-lease-farmer/README.md) | AUM rent settles but creates no grazable asset; paddock tools unreachable. |
| 82 | [fuel-logistics-farmer](fuel-logistics-farmer/README.md) | Fuel tiers/delivery live; duplicate scheduled-id crash; double fuel charge; shock never applied. |
| 83 | [labor-compliance-farmer](labor-compliance-farmer/README.md) | Filings/PPE/payroll settle; deadlines invisible; compliance economically cosmetic. |
| 84 | [label-compliant-applicator-farmer](label-compliant-applicator-farmer/README.md) | Label gate is data/penalty, not a booking gate in `standard`; 2x-rate spray books `OK`. |
| 85 | [spray-ticket-writer-farmer](spray-ticket-writer-farmer/README.md) | Tickets stored but inert; schema omits precision fields; legal 1.5 L/ac rate crashes. |
| 86 | [verification-ready-farmer](verification-ready-farmer/README.md) | Verification mutates state; no-log farms pass; clean audits cost 32,449c more. |
| 87 | [seasonal-hiring-farmer](seasonal-hiring-farmer/README.md) | Hiring settles; `seasonPhase` caller-supplied; onboarding never elapses; overdue wages hidden. |
| 88 | [hands-off-delegator-farmer](hands-off-delegator-farmer/README.md) | Delegation loop live; `delegationQualityPct` rewards blind trust; unprofitable. |
| 89 | [rotation-planner-farmer](rotation-planner-farmer/README.md) | Rotation quality wired; history only after harvest; `record_farm_plan amend:true` crash. |
| 90 | [conception-to-weaning-farmer](conception-to-weaning-farmer/README.md) | Chain exposed; calf crop cosmetic; no weaning stage or weaned-head product. |
| 91 | [acreage-report-spot-check-farmer](acreage-report-spot-check-farmer/README.md) | Accurate filing pays 306,000c at day 215; `get_fsa_payment` disagrees with settlement; closure has no tool. |

## Severity legend
- **Critical** — crashes or mis-settles a run, or lets a caller mint money.
- **High** — blocks or misleads a competent agent trying to run the strategy.
- **Medium** — dead/undocumented surface or survivable drift between intent and code.
- **Design** — intentional mechanic that still requires specific agent handling.

## Per-scenario documents
Each folder contains a `README.md` index, one document per stage from the prompt's section 3, and a `findings-and-fixes.md` with severity-ranked findings, exact file/symbol-level fixes, and any NEW defects found by fresh seed-1 probes.
