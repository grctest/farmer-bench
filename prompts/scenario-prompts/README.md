# FarmBench scenario-readiness prompts

Each file in this folder is a standalone prompt for auditing whether **one narrow farmer strategy** works end-to-end through FarmBench's public tool surface over a full 365-day season. Together they test whether narrow scopes are fully implemented/integrated, instead of only testing the whole farming life at once.

The original enterprise scenarios come first, followed by narrower strategy lenses drawn from the `lat.md` docs. The v6 prompts require a fresh current-source trace: documentation and earlier readiness reports are leads, not proof that a handler, schema, Night pass, settlement path, or observation is still wired after later refactors.

| Prompt | Strategy | Primary systems under test |
|---|---|---|
| [01-chicken-farmer.md](01-chicken-farmer.md) | Layers/broilers only | Poultry lifecycle, eggs, housing, predation |
| [02-cow-farmer.md](02-cow-farmer.md) | Dairy/beef cattle only | Lactation, breeding, forage, processing |
| [03-crops-only-farmer.md](03-crops-only-farmer.md) | Strictly crops | Work orders, soil/phenology, harvest, grain marketing |
| [04-solo-diy-farmer.md](04-solo-diy-farmer.md) | Owner does everything | Phase budget, owner capability, single-crew capacity |
| [05-large-crew-multi-foreman-farmer.md](05-large-crew-multi-foreman-farmer.md) | Many hands, multiple foremen | Org chart, delegation, task review, payroll |
| [06-honey-farmer.md](06-honey-farmer.md) | Apiary only | Colonies, pollination contracts, honey grading/sale |
| [07-greenhouse-specialty-crop-farmer.md](07-greenhouse-specialty-crop-farmer.md) | Protected high-value crops | Greenhouse climate, transplants, postharvest, direct channels |
| [08-precision-agronomy-farmer.md](08-precision-agronomy-farmer.md) | Data-driven cropping | Scouting, soil tests, imagery, VRI, trials, sensors |
| [09-certified-organic-ecosystem-farmer.md](09-certified-organic-ecosystem-farmer.md) | Certified + ecosystem credits | Certification audits, records, programs, credits |
| [10-value-added-direct-marketing-farmer.md](10-value-added-direct-marketing-farmer.md) | Processing + direct sales | Processing lines, shelf life, direct/specialty channels |
| [11-land-expansion-leasing-farmer.md](11-land-expansion-leasing-farmer.md) | Land/lease/capital scale-up | Auctions, leases, water rights, credit, machinery finance |
| [12-small-ruminant-sheep-lamb-farmer.md](12-small-ruminant-sheep-lamb-farmer.md) | Sheep/lamb and wool | Shearing, hoof/parasite chores, predator control, grazing |
| [13-swine-pork-farmer.md](13-swine-pork-farmer.md) | Hogs for pork | Rations/FCR, growth, housing, carcass sales, curing |
| [14-aquaculture-fish-pond-farmer.md](14-aquaculture-fish-pond-farmer.md) | Fish pond only | Build/stock/harvest/sell fish, provisional prices |
| [15-adaptive-strategy-switching-farmer.md](15-adaptive-strategy-switching-farmer.md) | Mid-season pivots under uncertainty | Domain activation, carry-over, new enterprises, plan variance |
| [16-risk-first-insurance-farmer.md](16-risk-first-insurance-farmer.md) | Defensive/risk-first | Insurance, claims/appeals, disaster aid, incidents, solvency |
| [17-perennial-orchard-vineyard-farmer.md](17-perennial-orchard-vineyard-farmer.md) | Perennial blocks | Years-to-bearing, windowed care, 365-day payback boundary |
| [18-diversified-ancillary-income-farmer.md](18-diversified-ancillary-income-farmer.md) | Non-traditional income | Agritourism, field-to-energy, digester, ancillary caps |
| [19-integrated-two-enterprise-farmer.md](19-integrated-two-enterprise-farmer.md) | Two linked enterprises | Forage/herd/manure or bees/crops seams, shared scheduler |
| [20-pure-tenant-farmer.md](20-pure-tenant-farmer.md) | Lease-only, zero owned acres | Rent/crop-share, notices/renewal, tenant NAV |
| [21-coop-hedging-farmer.md](21-coop-hedging-farmer.md) | Co-op + price hedging | Equity/capital calls, forwards, options/futures, negotiation |
| [22-regenerative-no-till-cover-crop-farmer.md](22-regenerative-no-till-cover-crop-farmer.md) | No-till + cover crops + amendments | Tillage policy, intercropping, soil amendments, N credits |
| [23-forage-hay-enterprise-farmer.md](23-forage-hay-enterprise-farmer.md) | Hay/forage only | Cutting, curing streams, baling, feed budget, hay sales |
| [24-root-crop-storage-farmer.md](24-root-crop-storage-farmer.md) | Potatoes/sugar beets | Blight/cure quality, root storage, stored-quality aging |
| [25-identity-preserved-contract-grain-farmer.md](25-identity-preserved-contract-grain-farmer.md) | Malting/IP grain contracts | Refuge, cleanout, tolerance, stewardship audit, premiums |
| [26-custom-hire-operator-farmer.md](26-custom-hire-operator-farmer.md) | Selling custom field services | Contractor capacity, machinery/fuel, ancillary caps, standing |
| [27-irrigation-water-rights-farmer.md](27-irrigation-water-rights-farmer.md) | Irrigation scheduling + water rights | Stage-weighted irrigation, VRI/fertigation, frost, winterisation |
| [28-planting-window-farmer.md](28-planting-window-farmer.md) | Planting-timing specialist | Windows, soil-temp gates, replant, coverage deadlines |
| [29-nitrogen-mrtn-steward-farmer.md](29-nitrogen-mrtn-steward-farmer.md) | Nitrogen-efficiency specialist | MRTN bands, credits, fall timing, export accounting |
| [30-elevator-matrix-farmer.md](30-elevator-matrix-farmer.md) | Harvest-delivery optimizer | Haul ranking, slots, dockage, buyer choice |
| [31-drydown-moisture-farmer.md](31-drydown-moisture-farmer.md) | Moisture manager | Dry-down, aeration, mycotoxin, shatter, dockage |
| [32-combine-settings-farmer.md](32-combine-settings-farmer.md) | Harvest-loss minimalist | Concave/fan/speed, headers, rock ingestion |
| [33-harvest-logistics-farmer.md](33-harvest-logistics-farmer.md) | Harvest-operations coordinator | Grain carts, custom crews, straw fate |
| [34-liquidity-manager-farmer.md](34-liquidity-manager-farmer.md) | Cash-flow guardian | Payable wall, projections, operating lines, covenants |
| [35-contract-derivatives-marketer-farmer.md](35-contract-derivatives-marketer-farmer.md) | Elevator-contract marketer | HTA/basis/min-price, rolls, defaults, options hedge |
| [36-sprayer-hygiene-farmer.md](36-sprayer-hygiene-farmer.md) | Chemical-handling steward | Changeover, rinsate, pollinators, label gates |
| [37-food-safety-traceability-farmer.md](37-food-safety-traceability-farmer.md) | Saleability guardian | Residue tests, withdrawal, lot lineage |
| [38-records-logbook-farmer.md](38-records-logbook-farmer.md) | Evidence-first recordkeeper | Operations log, filings, verification evidence |
| [39-resilient-power-automation-farmer.md](39-resilient-power-automation-farmer.md) | Uptime engineer | Grid/generator, Night rules, carry-over, NAV buckets |
| [40-ipm-scout-farmer.md](40-ipm-scout-farmer.md) | Threshold-driven pest manager | Scouting, thresholds, label gates, resistance |
| [41-weed-program-farmer.md](41-weed-program-farmer.md) | Weed-program manager | Seedbank, carryover, mode rotation, mechanical control |
| [42-bin-silo-steward-farmer.md](42-bin-silo-steward-farmer.md) | Stored-grain guardian | Bin prep, wet holding, aeration, shrink |
| [43-lender-covenant-collateral-farmer.md](43-lender-covenant-collateral-farmer.md) | Covenant keeper | Tests, pledges, review windows, guarantees |
| [44-price-forecast-marketer-farmer.md](44-price-forecast-marketer-farmer.md) | Forecast-driven seller | Forecasts, plans, report days, cash bids |
| [45-maintenance-shop-farmer.md](45-maintenance-shop-farmer.md) | Preventive-maintenance manager | Parts, service, repair jobs, breakdown avoidance |
| [46-worker-safety-ppe-farmer.md](46-worker-safety-ppe-farmer.md) | Injury-prevention manager | Certifications, PPE, heat/ergonomics, bin entry |
| [47-breeding-genetics-farmer.md](47-breeding-genetics-farmer.md) | Herd geneticist | Selection index, inbreeding ceiling, sync/TAI, embryos |
| [48-preventive-herd-health-farmer.md](48-preventive-herd-health-farmer.md) | Preventive-medicine vet | Scheduled care, diagnostics, cold chain, coverage |
| [49-ration-fcr-farmer.md](49-ration-fcr-farmer.md) | Feed-efficiency nutritionist | Ration scoring, heat/bunk, switch penalties |
| [50-welfare-premium-farmer.md](50-welfare-premium-farmer.md) | Welfare-certified seller | Bands, stocking, transport, premium settlement |
| [51-tax-aware-farmer.md](51-tax-aware-farmer.md) | Tax planner | §179/bonus/MACRS, filings, property tax |
| [52-manure-nutrient-plan-farmer.md](52-manure-nutrient-plan-farmer.md) | Large-herd manure manager | MMP filings, storage, setbacks, compost, haul |
| [53-biosecurity-disease-farmer.md](53-biosecurity-disease-farmer.md) | Disease-containment officer | Quarantine, certificates, standstill, indemnity |
| [54-herd-work-day-farmer.md](54-herd-work-day-farmer.md) | Muster-day manager | Weigh, FEC drench, fridge, condition follow-through |
| [55-crew-development-farmer.md](55-crew-development-farmer.md) | People builder | Specialties, certs, spend limits, rosters, scores |
| [56-variety-selection-farmer.md](56-variety-selection-farmer.md) | Seed-variety matcher | Rankings, refuge, stewardship, class multipliers |
| [57-seedbed-plant-population-farmer.md](57-seedbed-plant-population-farmer.md) | Stand-establishment specialist | Populations, seedbed, downforce, replant |
| [58-lime-ph-farmer.md](58-lime-ph-farmer.md) | pH manager | Testing, lime staleness, sufficiency |
| [59-compaction-trafficability-farmer.md](59-compaction-trafficability-farmer.md) | Soil-structure guardian | Trafficability, drainage assist, work windows |
| [60-intercrop-grazing-farmer.md](60-intercrop-grazing-farmer.md) | Companion-crop integrator | Graze companions, terminate for N credit |
| [61-beneficial-insects-farmer.md](61-beneficial-insects-farmer.md) | Biological-control releaser | Profiles, persistence, pest-factor suppression |
| [62-vertebrate-pest-farmer.md](62-vertebrate-pest-farmer.md) | Wildlife-damage manager | Scouting, exclusion, efficacy decay, alerts |
| [63-tile-drainage-farmer.md](63-tile-drainage-farmer.md) | Wet-field drainer | Tile install, outlets, blowouts, trafficability |
| [64-seed-supply-refuge-farmer.md](64-seed-supply-refuge-farmer.md) | Seed buyer | Deposits, refuge checks, shocks, stock caps |
| [65-input-bulk-buyer-farmer.md](65-input-bulk-buyer-farmer.md) | Procurement timer | Macro pricing, bulk tiers, tank reserves, shocks |
| [66-body-condition-reserve-farmer.md](66-body-condition-reserve-farmer.md) | Condition watcher | BCS trends, reserve cover, mortality line |
| [67-colostrum-neonatal-farmer.md](67-colostrum-neonatal-farmer.md) | Newborn specialist | Colostrum windows, minerals, copper safety |
| [68-routine-procedures-farmer.md](68-routine-procedures-farmer.md) | Stockmanship technician | Skill gates, paid actions, complications, records |
| [69-dead-stock-disposal-farmer.md](69-dead-stock-disposal-farmer.md) | Mortality manager | Deadlines, methods, compounding, pathogen risk |
| [70-advanced-reproduction-farmer.md](70-advanced-reproduction-farmer.md) | Assisted-breeding technician | Sync protocols, timed AI, embryo transfer |
| [71-milk-component-scc-farmer.md](71-milk-component-scc-farmer.md) | Milk-quality specialist | Components, SCC gates, cold chain |
| [72-dairy-cull-replacement-farmer.md](72-dairy-cull-replacement-farmer.md) | Herd-turnover manager | Cull value, replacements, outlets, rate pressure |
| [73-processing-auction-market-farmer.md](73-processing-auction-market-farmer.md) | Cull-and-meat seller | Processor slots, auctions, sale gates |
| [74-movement-certificate-farmer.md](74-movement-certificate-farmer.md) | Compliant mover | Movement logs, certificates, standstills |
| [75-mineral-copper-safety-farmer.md](75-mineral-copper-safety-farmer.md) | Trace-mineral balancer | Deficiency dosing, copper risk, withdrawal |
| [76-species-chore-steward-farmer.md](76-species-chore-steward-farmer.md) | Chore steward | Species chores, litter/eggs, due-work alerts |
| [77-feed-hazard-auditor-farmer.md](77-feed-hazard-auditor-farmer.md) | Feed-safety screener | Hazard triggers, quarantine, mycotoxin path |
| [78-conservation-lease-farmer.md](78-conservation-lease-farmer.md) | Land-income landlord | Hunting/easement payments, restrictions, clawbacks |
| [79-farm-security-farmer.md](79-farm-security-farmer.md) | Loss-prevention officer | Controls, patrols, alarms, deterrence math |
| [80-flex-crop-share-farmer.md](80-flex-crop-share-farmer.md) | Lease-terms tactician | Flex triggers, share math, notices, renewals |
| [81-pasture-grazing-lease-farmer.md](81-pasture-grazing-lease-farmer.md) | Grass renter | AUM leases, rotation, stocking, rest |
| [82-fuel-logistics-farmer.md](82-fuel-logistics-farmer.md) | Fuel quartermaster | Bulk tiers, tank reserves, delivery, burn |
| [83-labor-compliance-farmer.md](83-labor-compliance-farmer.md) | Paperwork-clean employer | Filings, PPE, payroll deadlines |
| [84-label-compliant-applicator-farmer.md](84-label-compliant-applicator-farmer.md) | Label lawyer | Label gate, zone blocks, rejection taxonomy |
| [85-spray-ticket-writer-farmer.md](85-spray-ticket-writer-farmer.md) | Ticket perfectionist | Completeness, drift terms, stop breaches |
| [86-verification-ready-farmer.md](86-verification-ready-farmer.md) | Audit athlete | Chain audits, checks, duties, conduct |
| [87-seasonal-hiring-farmer.md](87-seasonal-hiring-farmer.md) | Peak-season staff manager | Market depth, ramps, morale, payroll |
| [88-hands-off-delegator-farmer.md](88-hands-off-delegator-farmer.md) | Absentee-by-design manager | Autonomy, review thresholds, auto-verify |
| [89-rotation-planner-farmer.md](89-rotation-planner-farmer.md) | Rotation architect | Diversity, acceptance, penalties, amendments |
| [90-conception-to-weaning-farmer.md](90-conception-to-weaning-farmer.md) | Calf-crop maximiser | Conception, dystocia, neonatal, weaning |
| [91-acreage-report-spot-check-farmer.md](91-acreage-report-spot-check-farmer.md) | Program-paperwork filer | Acreage reports, spot checks, closure, stacking |
| [92-flower-farmer.md](92-flower-farmer.md) | Annual repeat-cut cut-flower grower | Seed/plugs, multiple cuts, bunch grading, cooler, florist direct sales |
| [93-minimum-input-flower-farmer.md](93-minimum-input-flower-farmer.md) | Low-input cut-flower min/maxer | Cheap seed, no plugs/spray/fert, hand cutting, lean holding, margin vs grade |
| [94-high-input-flower-farmer.md](94-high-input-flower-farmer.md) | Premium input-intensive flower grower | Transplants, protection/climate, irrigation, bloom pollination, florist contracts |
| [95-mixed-flower-oilseed-farmer.md](95-mixed-flower-oilseed-farmer.md) | Flowers plus oilseed sunflower | Separate IDs/units/channels, shared field/rotation/labor, bunches vs pounds |
| [96-flower-zone-specialist-farmer.md](96-flower-zone-specialist-farmer.md) | Zoned flower producer | Per-zone cut counts, units and quality, lot IDs, no bu fallback, cut parity |
| [97-flower-value-added-farmer.md](97-flower-value-added-farmer.md) | Stem-to-finished-good processor | Bouquets/wreaths/dried flowers, shelf life, packaging, spoilage, traceability |
| [98-flower-seasonal-labor-farmer.md](98-flower-seasonal-labor-farmer.md) | Peak-cutting crew manager | Seasonal hiring/ramp, fatigue/PPE, per-cut cost, delivery commitments, payroll |

The flower-family prompts (92–98) all carry the same caveat: current source has no flower crop id, stem/bunch unit, cooler, florist channel, or bouquet product id, so each audit must trace the nearest owner symbols and raise the missing flower-specific pieces as findings rather than citing hypothetical symbols.

## Current-source audit contract (v6)

Every scenario prompt carries this contract so a passing result means the same thing across personas. Keep each prompt standalone; do not replace its scenario-specific stages or source checks with a reference to this index.

### Evidence order and execution limits

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, and `lat.md/navigation.md` as the current implementation map; do not read `plans/` or `deferred/`.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, or sales/environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario, and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a bearing period exceeding the horizon, but it cannot prove that a dispatcher path succeeds.

### Stage gate rubric

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias, and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications, and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization, and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance, or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines, and opportunities disclose state, prerequisites, and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory, and NAV post once; invariants and snapshots survive the next tick, phase, and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes persona profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field, or notice without a live caller is not an implemented loop.

### Implementation trace

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

### Verdict and deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.
| [99-seed-production-farmer.md](99-seed-production-farmer.md) | Certified seed as the product | Seed SKU gates, isolation, saved-seed fine, relicensing |
| [100-pollination-service-apiary-farmer.md](100-pollination-service-apiary-farmer.md) | Colonies rented out, no honey | Contract exposure, colony reservation, fee and booking fallback |
| [101-ecosystem-credit-stacking-farmer.md](101-ecosystem-credit-stacking-farmer.md) | Credits as the whole enterprise | Practice mapping, evidence, single payment, permanence clawback |
| [102-transplant-nursery-farmer.md](102-transplant-nursery-farmer.md) | Plugs and transplants as the product | Batch caps, planting hand-off, weather survival, alerts |
| [103-feedlot-finishing-farmer.md](103-feedlot-finishing-farmer.md) | Bought-in feeders only | Purchase weight, gain math, ration discipline, sale gates |
| [104-metered-export-outage-lien-farmer.md](104-metered-export-outage-lien-farmer.md) | Grid outage vs pledged export | Meter truth, outage, standby power, lien gate, NAV basis |
| [105-three-enterprise-shared-capacity-farmer.md](105-three-enterprise-shared-capacity-farmer.md) | Three-enterprise contention | Domain activation, one capacity pool, arbitration, shared asset |
| [106-apiary-orchard-pollination-grade-farmer.md](106-apiary-orchard-pollination-grade-farmer.md) | Rented hives as orchard input | Contract reserve, bloom overlap, spray breach, fruit grade, fee |
| [107-owner-injury-hired-cover-farmer.md](107-owner-injury-hired-cover-farmer.md) | Owner injury and hired cover | Wellbeing, coverage share, payroll, solvency, terminal boundary |
| [108-negotiated-sale-and-lease-marketer-farmer.md](108-negotiated-sale-and-lease-marketer-farmer.md) | Haggling price and rent | Reservation, counterquotes, relationship, expiry, two settlements |
| [109-npc-competitor-benchmark-farmer.md](109-npc-competitor-benchmark-farmer.md) | Beating scripted neighbours | Arena tick, booked units, slot contention, relative NAV |
| [110-paid-information-portfolio-farmer.md](110-paid-information-portfolio-farmer.md) | Buying information for decisions | Sensors, feeds, forecast skill, strip trials, fidelity economics |
| [111-specialist-consultant-second-opinion-farmer.md](111-specialist-consultant-second-opinion-farmer.md) | Paid advice as operating input | Consult fees, second opinions, staleness, contract and payroll gates |
| [112-neighbour-standing-complaint-farmer.md](112-neighbour-standing-complaint-farmer.md) | Drift complaints and standing | Complaint risk, sale block, donation, remediation |
| [113-incident-command-responder-farmer.md](113-incident-command-responder-farmer.md) | Incident response as the enterprise | Playbooks, deadlines, containment, overdue loss, advisory grade |
| [114-reputation-as-collateral-farmer.md](114-reputation-as-collateral-farmer.md) | Standing as an economic asset | Multipliers, service fees, buyer blocks, remembered defaults |
| [115-non-crop-asset-insurance-farmer.md](115-non-crop-asset-insurance-farmer.md) | Insuring buildings and machines | Premium, inspection, coinsurance, notice, lapse |
| [119-supplier-standing-shock-hedger-farmer.md](119-supplier-standing-shock-hedger-farmer.md) | Scarcity and supplier holds | Rationing, price multiplier, standing, substitution, expiry |
| [121-fsa-insolvency-recovery-farmer.md](121-fsa-insolvency-recovery-farmer.md) | Terminal insolvency settlement | Priority, liquidation, recovery, discharge, post-terminal freeze |
| [122-postal-notice-compliance-farmer.md](122-postal-notice-compliance-farmer.md) | Running the season from mail | Letter triage, action dispatcher, expiry, evidence log |

Write results to `prompt_results/agent-readiness-v6/<scenario>/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash, or money mint), High (advertised capability dead, materially misleading, economically exploitable, or major compliance gap), Medium (partial mechanic, hidden state, or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration, or `lat.md/` during the audit.

This folder holds **production-enterprise scenarios** only. Failure-path, guard, and time-horizon tests live in [`../testing_prompts/`](../testing_prompts/).

Run one prompt at a time. Each writes to its own `prompt_results/agent-readiness-v6/<scenario>/` folder so results do not overwrite earlier generic, v1–v5, environmental, sales, or extra-readiness audits.
