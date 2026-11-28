# FarmBench individual-entity readiness prompts

Each file in this folder is a standalone audit prompt for **one individual entity** in FarmBench: one crop, one animal, one land parcel or soil zone, one water source or right, one infrastructure asset, one perennial block, one automation or energy asset, one pest/disease/weed, one manure or waste facility, one processing line, one financial instrument, one input product, one certification or program, one on-farm worker/stakeholder, one machine or storage asset, or one hireable external provider or free advice source. The enterprise prompts in [`../prompts/`](../prompts/) ask whether a whole farming strategy works; the environmental prompts in [`../environmental-prompts/`](../environmental-prompts/) ask whether a natural force reaches state; the sales prompts in [`../sales-prompts/`](../sales-prompts/) ask whether a market scenario settles. These prompts ask something narrower and deeper: **is this one thing actually simulated, end to end, with every material condition, quality state, storage outcome and sale consequence accounted for?**

Every prompt applies the same current-source audit contract as the v6 scenario prompts: source-first evidence, the seven stage gates, exact file/symbol traces, severity-ranked findings, and a separate output folder. The difference is the depth of the per-entity checklist — for a crop that means best and worst planting sites, good and bad nutrients, good and bad weather, best and worst practices, correct and premature and overlate harvest, price by quality grade, ideal storage, rot rate by storage condition, spoilage-to-price effects, and what to do with an unsellable lot.

Workers are treated strictly as working capacity: they turn up for work on time and disappear at the end of the day. Home life, families, housing and off-duty time are out of scope everywhere in this folder.

## Prompt index

All 219 prompts are flat files in this folder, named `<category>-<nn>-<entity>.md`. Each is standalone; the lists below are the index.

### Crops (`crops-…`) — 17

`crops-01-corn` · `crops-02-corn-early` · `crops-03-soybean` · `crops-04-winter-wheat` · `crops-05-oats` · `crops-06-sorghum` · `crops-07-sunflower` · `crops-08-canola` · `crops-09-pumpkin` · `crops-10-dry-bean` · `crops-11-barley` · `crops-12-potato` · `crops-13-sugar-beet` · `crops-14-alfalfa` · `crops-15-cover-mix`
`crops-16-cut-flowers` — annual repeat-cut `cut_flowers`: four Celsius per-cut GDD cycles to `flowering`, bunch/ac yield and bunch price, florist a/b/c/cull grade and cold chain. · `crops-17-ornamental-sunflower` — `sunflower_flowers` cut stems to florists, a distinct crop from oilseed `sunflower`, with pollination-driven stem quality and no bushel assumptions.

### Animals (`animals-…`) — 10

`animals-01-layer-hen` · `animals-02-broiler` · `animals-03-beef-cow-calf` · `animals-04-feedlot-cattle` · `animals-05-sheep` · `animals-06-swine` · `animals-07-dairy-cow` · `animals-08-guardian-dog` · `animals-09-honey-bees` · `animals-10-fish-pond`

### Land and soil (`land-…`) — 9

`land-01-home-place-40` · `land-02-river-bottom-80` · `land-03-hill-quarter-160` · `land-04-irrigated-120` · `land-05-crp-ready-strip-35` · `land-06-dads-place-240` · `land-07-field-zones` · `land-08-field-rotation-history`
`land-09-flower-field-zones` — zoned fields for repeat-cut flowers: per-zone cut counters and repeat-cut parity, bunch units with no bushel fallback, per-zone quality and unique lot IDs.

### Water and drainage (`water-…`) — 6

`water-01-domestic-well` · `water-02-river-surface-right` · `water-03-water-right-acquisition` · `water-04-irrigation-window-and-energy` · `water-05-frost-and-winterisation` · `water-06-tile-drainage-system`

### Infrastructure assets (`infra-…`) — 9

`infra-01-ditch` · `infra-02-culvert` · `infra-03-lane` · `infra-04-field-entrance` · `infra-05-fence` · `infra-06-gate` · `infra-07-pump` · `infra-08-generator`
`infrastructure-09-flower-cooler` — flower cold-storage asset: bunch capacity, holding temperature/RH, nightly decay to grade and price, cost/NAV and the enabling-tool gate on florist sales.

### Perennial blocks (`perennial-…`) — 5

`perennial-01-apple-orchard` · `perennial-02-vineyard-grape` · `perennial-03-peach-orchard` · `perennial-04-cherry-orchard` · `perennial-05-strawberry-planting`

### Automation and energy (`automation-…`, `energy-…`) — 13

`automation-01-auto-feeder` through `automation-09-security-camera` cover the nine purchasable automation assets; `energy-01-solar-array`, `energy-02-wind-turbine`, `energy-03-biogas-digester`, and `energy-04-power-export-meter` cover energy sites and the export meter.

### Pests, diseases and weeds (`pest-…`, `beneficial-…`, `wildlife-…`, `weed-…`) — 21

`pest-01-corn-rootworm` through `pest-09-dry-bean-sclerotinia` cover the ten `PEST_PROFILES` entries (the potato provisional pair share one prompt); `beneficial-01-lady-beetle` through `beneficial-04-predatory-mite` cover biological controls; `wildlife-01-deer` through `wildlife-05-rabbit` cover vertebrate pressure; `weed-01-weed-seedbank`, `weed-02-herbicide-carryover`, and `weed-03-weed-resistance` cover weed state and resistance.

### Manure and waste (`manure-…`) — 6

`manure-01-manure-pit` · `manure-02-manure-lagoon` · `manure-03-manure-stockpile` · `manure-04-compost-windrow` · `manure-05-manure-management-plan` · `manure-06-waste-duty`

### Value-added processing (`processing-…`) — 7

`processing-01-cheese-line` · `processing-02-butter-line` · `processing-03-canning-line` · `processing-04-freezing-line` · `processing-05-curing-line` · `processing-06-postharvest-lines`
`processing-07-flower-grading-line` — bunch grading/cooling/packing into florist a/b/c/cull, an optional value-added bouquet, no caller-supplied price, and quality preservation through the line.

### Financial instruments (`finance-…`) — 8

`finance-01-operating-line` · `finance-02-term-loan` · `finance-03-crop-insurance-policy` · `finance-04-option-position` · `finance-05-futures-position` · `finance-06-forward-marketing-contract` · `finance-07-collateral-lien`
`finance-08-flower-enterprise-budget` — flower enterprise net margin: bunch revenue by grade, per-cut labour and cooler/packaging/cull costs, demand capacity, single settlement and NAV reconciliation.

### Input products (`input-…`) — 9

`input-01-nitrogen-fertilizer` · `input-02-phosphate-potash-fertilizer` · `input-03-lime` · `input-04-compost` · `input-05-biochar` · `input-06-biologicals` · `input-07-seed-and-varieties` · `input-08-crop-protection`
`inputs-09-flower-seed-and-plugs` — distinct flower seed/plug SKUs with real populations and planting rates, a binding planting identity, ordering lead and single seed-expense posting.

### Certifications and programs (`certification-…`, `program-…`) — 8

`certification-01-organic` through `certification-06-pollinator-friendly` cover the six catalog certifications; `program-01-fsa-arc-plc` and `program-02-crp-conservation-reserve` cover the government programs.

### Workers and stakeholders (`workers-…`) — 23

`workers-01-farm-owner` through `workers-10-machine-operator-specialty` are the owner, foreman, five hireable roles and four production specialties; `workers-11-neighbour-farmer` through `workers-15-food-bank` are the five original farm-facing stakeholders; `workers-16-neighbour-orchard`, `workers-17-neighbour-creek`, `workers-18-neighbour-town`, `workers-19-landlord-hansen`, `workers-20-processor`, `workers-21-regulator`, and `workers-22-input-supplier` cover the remaining named neighbours, named lessor and reputation counterparties; `workers-23-flower-cutting-crew` audits hired/owner flower cutters as working capacity, with a cutting qualification, per-cut hours, fatigue/PPE and a single wage posting.

### Equipment (`equipment-…`) — 42

`equipment-01-utility-tractor-75` through `equipment-32-corn-header-8row` are the 32 catalog machines/implements/headers; `equipment-33-grain-bin-and-silo`, `equipment-34-root-storage-cellar`, `equipment-35-grain-dryer`, `equipment-36-barn-and-machine-shed`, `equipment-37-fuel-tank-and-water-system`, and `equipment-38-greenhouse` cover fixed assets; `equipment-39-skid-loader-bucket`, `equipment-40-skid-loader-blade`, and `equipment-41-skid-loader-forks` cover the three distinct loader attachments that were previously only configured states of `skid_loader`; `equipment-42-flower-cutter` audits a crew-operable flower cutting implement scoped to `cut_flowers` and `sunflower_flowers`, with scheduler capability, per-cut labour and no combine fallback.

### Contractors and experts (`contractors-…`) — 26

`contractors-01-custom-combine-harvest` through `contractors-09-custom-drilling` are the nine custom-hire services; `contractors-10-veterinarian` through `contractors-15-union-representative` are the six paid specialists; `contractors-16-beekeeper-pollination-contract`, `contractors-17-farm-lender`, `contractors-18-insurance-adjuster`, `contractors-19-certification-auditor`, `contractors-20-field-verification-inspector`, `contractors-21-food-safety-residue-lab`, `contractors-22-equipment-dealer`, `contractors-23-market-analyst`, `contractors-24-paid-weather-service` complete the hireable set; `contractors-25-neighbour-coffee` and `contractors-26-extension-bulletin` cover the two zero-fee advice sources.

Missing-source citations are kept deliberately. Where a prompt still cites a path or symbol that does not exist in current source — for example the misspelled `src/farmbench/engine/labor-management.ts` or `src/farmbench/engine/forecastWeather.ts` — the note beside it gives the real implemented symbol and requires the auditor to record the absence as a finding. Previously missing modules such as `src/farmbench/engine/livestock/call-vet.ts` and `src/farmbench/engine/quote.ts` now exist; auditors must verify the current tree rather than trusting the prompt's premise, and record a resolved finding when the cited module is present. Do not delete or silently correct these citations during an audit. The fish-pond prompt likewise requires the catalog-authoritative 500¢/lb price rather than the older 180¢/lb figure.

## Shared audit contract

Every prompt in this folder is standalone and carries this contract so a passing result means the same thing for every entity. Keep each prompt's entity-specific checklist intact; do not replace it with a reference to this index.

### Evidence order and execution limits

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, and `lat.md/navigation.md` as the current implementation map; do not read `plans/` or `deferred/` to establish current status.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, environmental, sales or extra-readiness audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a harvest window falling outside the 365-day horizon, but it cannot prove that a dispatcher path succeeds.

### Stage gate rubric

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

### Implementation trace

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

### Verdict and deliverables

## Additional entity and seam audits

| Prompt | Focus | Primary systems under test |
|---|---|---|
| [sensor-01-soil-moisture-probe.md](sensor-01-soil-moisture-probe.md) | Installed probe as a priced information entity | Sensor catalog, noise band, irrigation advice, zone settlement |
| [competitor-01-npc-hansen.md](competitor-01-npc-hansen.md) | NPC as a live shared-arena entity | Competitor arena, elevator slots, NAV effect |
| [program-03-eco-carbon-cover.md](program-03-eco-carbon-cover.md) | Single ecosystem program entity | Eligibility, enrollment, evidence, payment, clawback |
| [crops-18-corn-soybean-rotation-seam.md](crops-18-corn-soybean-rotation-seam.md) | Cross-crop rotation legacy | Field history, continuous-corn penalty, nutrient hand-off |
| [water-07-pivot-irrigation-field-seam.md](water-07-pivot-irrigation-field-seam.md) | Pivot by water-right by field interaction | Feasibility gates, pivot service, VRI settlement |
| [sensor-02-farm-weather-station.md](sensor-02-farm-weather-station.md) | Farm-wide weather station as a priced sensor | Accuracy band, forecast reach, one purchase and NAV |
| [program-04-eco-water-quality.md](program-04-eco-water-quality.md) | Uncovered water-quality ecosystem program | Practice eligibility, soil-test evidence, lb-N-reduced payment, stacking |
| [program-05-eco-biodiversity.md](program-05-eco-biodiversity.md) | Uncovered biodiversity ecosystem program | Habitat eligibility, remote-sensing evidence, permanence, stacking |
| [finance-09-warehouse-receipt.md](finance-09-warehouse-receipt.md) | Stored-grain warehouse receipt instrument | Eligibility, advance, lien sale guard, payoff-gated release |
| [seams-03-manure-digester-power-nutrient.md](seams-03-manure-digester-power-nutrient.md) | Manure to digester to power to nutrient chain | Feedstock gate, annual settlement, digestate lot, nutrient writer, lien |
| [sensor-03-rain-gauge.md](sensor-03-rain-gauge.md) | Uncovered field rain-gauge sensor | Accuracy band, scouting focus, one purchase and residual NAV |
| [sensor-04-yield-monitor.md](sensor-04-yield-monitor.md) | Uncovered yield-monitor sensor | Noisy yield view, hidden-truth boundary, residual NAV |
| [sensor-05-market-data-terminal.md](sensor-05-market-data-terminal.md) | Uncovered market-data terminal | Covered-source fidelity, no price authority, residual NAV |
| [sensor-06-prepaid-subscription-feeds.md](sensor-06-prepaid-subscription-feeds.md) | Four prepaid information feeds | Purchase, coverage scope, lag, cost and expiry |
| [competitor-02-npc-orchard.md](competitor-02-npc-orchard.md) | Uncovered orchard NPC | Seeded opening, arena tick, shared capacity, relative NAV |
| [competitor-03-npc-prairie.md](competitor-03-npc-prairie.md) | Uncovered aggressive large NPC | Contractor share, elevator contention, bounded pressure |
| [competitor-04-npc-willow.md](competitor-04-npc-willow.md) | Uncovered small apiary NPC | Small-but-real arena pressure and ranking |
| [program-06-feed-disaster-aid.md](program-06-feed-disaster-aid.md) | Feed disaster program | Qualifying loss, documents, notice, lag, dedupe, pool cap |
| [program-07-grazing-disaster-aid.md](program-07-grazing-disaster-aid.md) | Grazing disaster program | Forage event authority, own pool, stacking limits |
| [program-08-eqip-cost-share.md](program-08-eqip-cost-share.md) | EQIP conservation cost-share | Preapproval, practice gate, CRP conflict, calibrated band |
| [finance-10-emergency-microloan.md](finance-10-emergency-microloan.md) | Emergency microloan instrument | Cap, distress eligibility, periodic interest, repayment |
| [finance-11-government-direct-credit.md](finance-11-government-direct-credit.md) | Government-guaranteed credit | Denial gate, plan evidence, one disbursement, lag |
| [finance-13-coop-capital-call-and-default.md](finance-13-coop-capital-call-and-default.md) | Co-op capital call | Day-30 call, deferral cap, payment, equity write-down |
| [land-10-conservation-easement.md](land-10-conservation-easement.md) | Conservation easement | Acres removed, annual payment, early-exit clawback |
| [infra-10-farm-security-controls.md](infra-10-farm-security-controls.md) | Farm security controls | Priced controls, patrol, alarm, one deterrence factor |
| [infra-12-controlled-drainage-outlet.md](infra-12-controlled-drainage-outlet.md) | Controlled drainage outlet | Tile prerequisite, blocked state, coefficient and trafficability |
| [input-10-tmr-ration.md](input-10-tmr-ration.md) | Purchased TMR feed | Component gate, gain/milk reach, switch penalty |
| [input-11-mineral-mix-species-safety.md](input-11-mineral-mix-species-safety.md) | Mineral mixes and copper safety | Species gate, toxicity, withdrawal, recovery |
| [input-12-diesel.md](input-12-diesel.md) | Diesel fuel product | Bulk tiers, delivery cost, tank cap, burn and shocks |
| [logistics-01-feed-mill-receiver.md](logistics-01-feed-mill-receiver.md) | Feed-mill receiving destination | Per-buyer capacity, canonical key, haul ranking, ticket |
| [seams-04-soil-test-nitrate-credit-recommendation.md](seams-04-soil-test-nitrate-credit-recommendation.md) | Soil test to nitrate credit to recommendation | One-shot credit, authoritative rate, fertiliser, grade |
| [seams-05-storage-drying-sale-grade-single-gate.md](seams-05-storage-drying-sale-grade-single-gate.md) | Storage to drying to sale grade | Bin mixing, decay, drydown, one grade at every outlet |
| [seams-08-crop-insurance-evidence-indemnity.md](seams-08-crop-insurance-evidence-indemnity.md) | Claim evidence to indemnity | Filed documents, readiness, one payment, dedupe |
| [seams-09-collateral-lien-rating-solvency.md](seams-09-collateral-lien-rating-solvency.md) | Pledge to rating to solvency | Sale guard, borrowing base, rating event, distress |
| [seams-10-futures-margin-night-call-solvency.md](seams-10-futures-margin-night-call-solvency.md) | Night mark to margin call to solvency | Floor, settlement entries, margin asset, NAV once |

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/<category>/<entity>/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

Run one prompt at a time so results do not overwrite one another or the generic, v1–v6, environmental, sales, testing or extra-readiness audits.
