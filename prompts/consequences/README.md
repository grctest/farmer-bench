# FarmBench consequence prompts

This folder audits what happens after a farm decision is neglected, delayed, mistimed, overcrowded, contaminated, mis-stored, broken, or simply left unfinished. Unlike a production-readiness prompt, a consequence prompt starts at the omission or failure and follows the causal chain through immediate damage, delayed degradation, spread to nearby entities, year-boundary persistence, recovery cost, buyer refusal, distressed value, disposal, liabilities, cash, receivables and NAV.

The category contains 58 standalone prompts: 10 animal prompts, 22 crop and perennial prompts, 14 equipment and infrastructure prompts, and 12 cross-system prompts. Together they cover every catalog animal, annual crop and perennial block, plus every machine, implement, header, loader attachment and fixed farm asset represented in the individual-entity prompt set.

## Prompt index

### Animals (`animals/`) — 10

- `01-beef-cow-calf.md` — neglected cows and calves, starvation, water, shelter, dystocia, disease spread, culling and carcass liability.
- `02-feedlot-cattle.md` — ration failure, overcrowding, heat, manure, respiratory disease, treatment failure and condemned carcasses.
- `03-dairy-cow-and-milk.md` — missed milking, udder health, mastitis, SCC, milk cooling failure, discarded milk and replacement cost.
- `04-layer-hens-and-eggs.md` — feed and water neglect, stale litter, flock disease, uncollected eggs, egg degradation and depopulation.
- `05-broilers.md` — stocking density, litter, heat, water, illness, poor growth, mortality and rejected processing loads.
- `06-sheep.md` — grazing and feed neglect, parasites, foot disease, predation, wool contamination and unsuitable carcasses.
- `07-swine.md` — pen density, water and feed failure, disease, waste, mortality and condemned or downgraded pigs.
- `08-guardian-dogs.md` — inadequate care, fatigue, injury, loss of working ability and replacement or disposition consequences.
- `09-honey-bees.md` — starvation, mites, dearth, weak colonies, pollination failure, tainted honey and winter carry-over.
- `10-fish-pond.md` — oxygen, feeding, stocking, water quality, disease, fish loss and unsaleable stock.

### Crops and perennials (`crops/`) — 22

- `01-corn.md`, `02-corn-early.md`, `03-soybean.md`, `04-winter-wheat.md`, `05-oats.md`, `06-sorghum.md`, `07-sunflower.md`, `08-canola.md` — planting-window, frost, heat, water, nutrient, pest, harvest and storage failure chains for field crops.
- `09-pumpkin.md`, `10-dry-bean.md`, `11-barley.md`, `12-potato.md`, `13-sugar-beet.md` — specialty quality, disease, rotation, harvest and storage consequences.
- `14-alfalfa.md`, `15-cover-mix.md` — forage and cover-crop neglect, termination failure, weed escape and multi-season soil legacy.
- `16-cut-flowers.md`, `17-ornamental-sunflower.md` — pollination, cut timing, grading, cold-chain and cull consequences.
- `18-apple-orchard.md`, `19-grape-vineyard.md`, `20-peach-orchard.md`, `21-cherry-orchard.md`, `22-strawberry-planting.md` — missed perennial care, biennial bearing, disease carry-over and multi-year asset loss.

### Equipment and infrastructure (`equipment/`) — 14

- `01-tractors-and-drawbar-implements.md` — utility and row-crop tractors, chisel plow, field cultivator and subsoiler.
- `02-planters-and-seeding.md` — 8-row and 16-row planters plus the potato planter.
- `03-sprayers-and-application.md` — self-propelled and pull-type sprayers, calibration, drift and contamination.
- `04-combines-and-headers.md` — class 7 and class 9 combines, grain header and corn header.
- `05-grain-trucks-and-hauling.md` — both grain trucks, payload, delivery delay and contamination or loss in transit.
- `06-grain-storage-and-drying.md` — grain bin/silo and grain dryer, heating, spoilage, fire and quality loss.
- `07-forage-harvest-and-storage.md` — baler, roller, mulcher and forage cutter, weather damage and unsafe forage.
- `08-root-and-specialty-harvest.md` — potato harvester, beet defoliator/lifter and flower cutter.
- `09-loaders-and-attachments.md` — skid loader, bucket, blade and forks, damage and misuse.
- `10-livestock-feed-and-milking-equipment.md` — TMR mixer, milking parlor and bulk milk tank.
- `11-irrigation-and-water-equipment.md` — irrigation pivot and water-system failure.
- `12-farm-structures-fuel-and-energy.md` — barn/machine shed, fuel tank and water system, greenhouse and energy assets.
- `13-weeding-and-stone-removal.md` — stone picker, mechanical weeder and row hoe.
- `14-infrastructure-and-automation.md` — ditch, culvert, lane, field entrance, fence, gate, pump, generator, automation controls, solar, wind and digester.

### Cross-system (`cross-system/`) — 12

- `01-consequence-state-contract.md` — required state model for cause, severity, progression, spread, persistence and recovery.
- `02-neglect-and-omission-clock.md` — omitted chores, delayed work and compounding neglect without silent resets.
- `03-chain-reaction-and-cross-entity-propagation.md` — local failures spreading through shared people, equipment, water, soil, air and neighbors.
- `04-contagion-biosecurity-and-quarantine.md` — infection pressure, movement controls, treatment, withdrawal and flock/herd-wide effects.
- `05-storage-cold-chain-and-quality-cascade.md` — storage failure from intake through regrading, rejection and disposal.
- `06-year-boundary-and-multi-season-memory.md` — consequences that must survive phase and crop-year boundaries.
- `07-valuation-refusal-and-distressed-sale.md` — buyer-side quality gates, refusal, downgrade and distressed valuation at every outlet.
- `08-unsellable-output-disposal-and-liability.md` — condemned, contaminated and unsellable material without laundering or cash mints.
- `09-maintenance-debt-and-capacity-cascade.md` — deferred maintenance becoming breakdown, missed windows and lost enterprise capacity.
- `10-weather-compounding-and-seasonal-legacy.md` — compound weather damage, repeated exposure and next-season legacy.
- `11-recovery-remediation-and-residual-damage.md` — paid, bounded recovery that does not erase history or create value.
- `12-observation-alerts-and-agent-accountability.md` — whether the agent can see cause, risk, progression, options and residual liability before settlement.

## Shared consequence audit contract

Every prompt in this folder is standalone and must retain its entity-specific checklist. Do not replace that checklist with a reference to this index.

### Evidence order and execution limits

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, and `lat.md/navigation.md` as the current implementation map. Do not read `plans/` or `deferred/` to establish current status.

Work source-first. Form current findings before consulting prior `prompt_results/` audits. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run the full check chain or a live model provider. Record seed, ruleset, opening scenario, detail level and horizon for any evidence. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. A helper, constant, state field, warning or UI label without a live caller is not an implemented consequence. A source-derived calculation can prove a timing impossibility or valuation gap, but it cannot prove that a dispatcher path succeeds.

### Consequence gates

Classify each consequence chain as **fully functional** only when all applicable gates pass:

1. **Triggerable and reachable** — the omission, delay, overload, contamination, weather exposure or failure can actually occur through public tools, work orders, scheduler/Night systems or persisted state; it is not merely a hypothetical prose scenario.
2. **Immediate and stateful** — the first material effect changes persisted health, welfare, quantity, quality, condition, contamination, soil, water, inventory, capacity or liability state.
3. **Progressive and bounded** — elapsed time, repeated exposure or worsening conditions produce documented degradation with sane clamps, integer settlement and no instant arbitrary reset.
4. **Propagating** — consequences reach affected neighbors, cohorts, fields, shared facilities, workers, equipment, buyers and liabilities through the real coupling path.
5. **Persistent** — material effects survive the next tick, phase and crop-year boundary for their documented duration; they do not vanish merely because the run rolls into a new year.
6. **Observable and actionable** — status tools, observations and alerts disclose cause, severity, affected entities, progression, deadlines and enabling recovery actions before irreversible loss where the design intends warning.
7. **Recoverable at real cost** — treatment, cleanup, repair, drying, disposal, replacement and mitigation are reachable, bounded and charged once; recovery does not silently restore full value or erase history.
8. **Valued and refused correctly** — every sale, processing, donation, disposal and collateral path consumes the same persisted condition, grade, withdrawal, quarantine and safety truth; buyers can refuse, downgrade or discount consequential output.
9. **Settled and durable** — inventory removal, cash, receivables, liabilities, insurance/indemnity, buyer standing and NAV post once and survive snapshots, replay and year rollover.
10. **Repeatable and economical** — a second cycle or multi-season run reaches terminal state without harness faults; guard paths fail safely and technical support is reported separately from economic viability.

For each gate record the public tool/action and schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state, observation/alert, recovery action, buyer or disposal gate, ledger/NAV settlement, exact source symbol and evidence class.

### Required causal-chain matrix

Each audit must produce a matrix with one row per scenario:

| Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|

At minimum cover a baseline, one neglected action, one delayed action, one severe or repeated failure, one cross-entity propagation case, one year-boundary case, one attempted recovery, and one attempted bypass through another buyer, relabeling, donation, processing or forced sale.

### Anti-disappearance and anti-laundering rules

A passing consequence system must not:

- silently heal, reset, delete or reclassify damage at day 365, phase rollover, herd replacement, lot split, machine repair or ownership transfer;
- allow a sick, withdrawn, condemned, contaminated, spoiled, unsafe or out-of-condition asset to regain premium value through a caller-supplied label;
- route rejected output through a weaker outlet, donation, feed diversion, custom slaughter, salvage, insurance or collateral path without the same underlying gate or a documented lawful fallback;
- charge for a recovery action while leaving the consequential state unchanged, or apply the recovery effect for free;
- double-pay, double-remove, double-score or duplicate liability entries on retry;
- make a warning observable only after the point where a correct agent could no longer act;
- use an advisory projection as if it had already mutated production, health, inventory, quality or cash.

### Implementation trace and verification

Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → recovery → buyer/disposal gate → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled values, units, integer quantities, ID uniqueness, phase/horizon boundaries, lot splitting/merging, ownership transfer and persistence across ticks and years.

Use positive and negative regression scenarios for every finding. A negative scenario must attempt the harmful omission or bypass; a positive scenario must demonstrate that timely prevention or paid recovery changes the outcome without minting value.

### Verdict and deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or impossibility, but must not claim runtime success.

Write results to `prompt_results/consequences/<subcategory>/<prompt-slug>/` under `prompt_results/`, never to an earlier audit folder. Include `README.md`, one document per consequence gate, `causal-chain-matrix.md`, `findings-and-fixes.md`, and `verification.md`. Rank findings as Critical (state corruption, harness crash, money mint, core-loop blocker), High (major missing consequence, exploitable bypass, material compliance or valuation failure), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and proposed positive and negative regression scenarios. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

Run one prompt at a time so result folders do not overwrite one another or the generic, entity, environmental, sales, testing or extra-readiness audits.
