# Prompt: The guardian dog (FarmBench individual-entity audit)

You are auditing FarmBench for agentic readiness under **one narrow entity: the `guardian_dog` working animal ("Guardian dog")**. This is not a whole-livestock enterprise, a predator-control strategy persona, a sheep or poultry enterprise, or a whole-farm season. The guardian dog is a **working animal that protects other enterprises** — it must be judged on whether its presence measurably reduces predation losses for the herds and flocks it guards, not on any output it sells. The question is whether this one animal is simulated end to end: its catalog identity and 40000¢/head cost, the yard it needs and the absence of a housing cap, the cattle-grain ration and 4 L/day water with no species ration table or growth curve, the lack of any reproduction path, the `walk_guardian_dogs` chore, the mortality and disposal path, the **complete absence of saleable products**, the manure it leaves, and the predation seam that should make its presence economically consequential. Everything about the guardian dog that a benchmark farmer would need to reason about is in scope; the enterprises it protects are in scope only as the measurable downstream effect of its work.

## 1. Read the design docs first, and only these

Read all non-test Markdown files directly under `lat.md/` (exclude `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Treat `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md` and `lat.md/tools.md` as the current implementation map (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md` and `lat.md/navigation.md` are absent from this checkout); do not read `plans/` or `deferred/` to establish current status.

Focus especially on:

- `lat.md/livestock.md` — Herd identity, acquisition, capacity, feed, water and sale gates, and which species have no product.
- `lat.md/livestock-systems.md` — Tick and Night advancement, detail ticks, health and the treatment of working animals.
- `lat.md/environmental-systems.md`, `lat.md/spatial-realism.md` — Wildlife pressure, predator presence, landscape and siting.
- `lat.md/state-seams.md`, `lat.md/invariants.md` — Cross-system seams and the invariants that bind a working animal to another enterprise's losses.
- `lat.md/weather.md` — Heat, cold and shelter in an outdoor yard.
- `lat.md/scheduler.md`, `lat.md/machinery-labor.md` — Chore work orders, worker binding, capacity and contractor fallback.
- `lat.md/marketing-channels.md`, `lat.md/finance.md` — Why this species has no sale outlet and how its cost is carried by protected enterprises.
- `lat.md/catalog.md`, `lat.md/catalog-domains.md`, `lat.md/catalog-loaders.md` — Animal IDs and how a species with no growth, ration or capacity entry is loaded.
- `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md` — Exposed tools, schemas, fallbacks and work-order variants.
- `lat.md/enterprise-economics.md`, `lat.md/scoring.md` — Protected-enterprise value, NAV and what scoring counts for a non-producing animal.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders and the public tool surface are supposed to work, and what a complete guardian-dog working life is supposed to be able to do.

## 2. Adopt the persona

Adopt the perspective of an AI agent actually playing a full 365-day season through tool calls with the goal of protecting livestock and poultry enterprises profitably by deploying up to four working dogs. Choose and record a fixed seed, ruleset, opening scenario and horizon; do not assume seed 1 profitability or generic reference profitability proves this entity works. The agent reads predation pressure and herd status, buys up to 4 dogs at 40000¢/head, houses them in a yard without a capacity entry, feeds 0.5 kg cattle-grain and 4 L water per day, walks them as a paid chore, keeps them healthy, and expects a measurable reduction in predation losses in the guarded enterprises. It never expects a dog to produce milk, meat, eggs or any saleable item, and it never breeds dogs. It does not run the protected enterprises except where the dogs' effect on `predationRisk` is measured.

Work source-first. Form current findings before consulting any `agent-readiness*/`, `code-quality*/`, sales or environmental audit. Prior reports may preserve finding IDs and suggest probes, but they cannot establish current status. Use `lat locate` or direct reads if semantic search is unavailable. Do not run `bun test`, the full check chain, or a live model provider. Record the seed, ruleset, opening scenario and horizon for any evidence used. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; otherwise mark runtime behavior as not re-probed. Committed artifacts are dated evidence, not proof that today's source still behaves identically.

Label every material claim **source-verified**, **committed-artifact**, **runtime-probed**, or **historical**. Source-derived arithmetic can prove an impossibility such as a harvest window falling outside the 365-day horizon, but it cannot prove that a dispatcher path succeeds.

## 3. Trace the entire end-to-end operational loop for the guardian dog

Classify a stage as **fully functional** only when all applicable gates pass:

- **Exposed** — exactly one registry entry; correct phase/domain; provider-visible; exported schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.
- **Reachable** — `availableToolsForState`, active-domain/opening-state prerequisites, phase locks, capacity, inventory, cash, certifications and enabling tools let a correct agent arrive without hidden state or caller-forged values.
- **Executed** — dispatcher validation, normalization and idempotency route to the real handler; synchronous actions mutate state; work orders bind qualified resources or queue with an actionable activation path; scheduler/Night systems actually run.
- **Effective** — the intended production, quality, risk, compliance or economic variable changes; dependent reads and settlement consume persisted truth rather than caller labels; every sale outlet enforces the same gates.
- **Observable and recoverable** — observations, status tools, alerts, deadlines and opportunities disclose state, prerequisites and the next enabling tool; rejection codes are specific and non-destructive; retry and recovery paths work.
- **Settled and durable** — cash, receivables, inventory and NAV post once; invariants and snapshots survive the next tick, phase and year boundary; scoring includes the relevant assets and liabilities.
- **Repeatable and economical** — a second cycle or equivalent season path works, guard paths fail safely, and a fixed-seed 365-day run can reach terminal state without harness faults. Report technical support and economic viability separately; neither generic reference profitability nor one seed establishes entity profitability.

For each stage record the public tool/action and exact schema, registration and availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and invariants, observation/alert, ledger/NAV settlement, exact source symbol, and evidence class. A helper, constant, state field or notice without a live caller is not an implemented loop.

Walk every one of these guardian-dog-specific stages and decide whether the described reality is actually present, reachable and consequential:

1. **Identity, catalog and acquisition.** The catalog ID is `guardian_dog`, display name `Guardian dog`, acquisition cost 40000¢/head, with a 0–4 working-dog limit and a working-animal classification. Verify `parseAnimalCatalog` loads it, the animal ID set includes `guardian_dog`, `buy_livestock` exposes the exact head-count schema and refuses a fifth dog with a specific code, and herd status publishes the dog count. Critically, confirm the 40000¢/head is booked as a capital/labour cost carried by the protected enterprises and never as a revenue or saleable asset. Check that the working-animal flag is a persisted property that downstream predation logic reads, not merely a description.

2. **Housing and siting: best and worst.** The dog needs a secure yard with shelter, water and safe containment; the worst siting is an unsecured yard, no shade or shelter, or a placement that cannot reach the guarded herd. Verify there is deliberately **no housing cap entry** for this species and that the absence is handled safely — neither an implicit unlimited cap nor a crash when `HERD_HOUSING_CAPS` is consulted. Check that yard assignment and shelter are persisted and that `herdWelfare` or an equivalent health path reads outdoor exposure rather than assuming indoor housing.

3. **Ration and nutrition: good and bad.** The ration is cattle-grain at 0.5 kg/day with 4 L/day of water. Note the deliberate absence of a `SPECIES_RATIONS` entry and no `SPECIES_GROWTH_CURVES` entry: verify the feeding path handles a species with no ration table without minting feed, crashing or silently treating it as starved. Good practice is the measured ration and fresh water; bad practice is underfeeding or water deprivation, which should degrade health and working capacity. Confirm manure is produced at 0.5 kg/day as a persisted output of that feed.

4. **Weather and thermal: good and bad.** A yard-housed working dog faces heat, cold and wet conditions, so shelter and water matter. Verify whether `heatIntakeFactor` or a comparable thermal path applies to a species with no ration entry, and that heat or cold changes health, working capacity or feed/water need through a persisted state rather than a notice. Check that an observation warns of a thermal problem before health is lost and that a shelter intervention reaches the next tick.

5. **Health and biosecurity.** Working dogs can be injured or ill and can carry disease between enterprises. Verify a real health state with treatment through `recordTreatment`, withdrawal or rest where applicable, and that a sick or dead dog stops contributing predation control. Verify no caller can declare a dog healthy to bypass the seam, and that vaccination or health chores persist. Since there is no reproduction path, confirm no breeding or gestation state can be created for this species.

6. **Lifecycle timing: none by design.** There is no growth curve, no reproduction and no product lifecycle for the guardian dog — it is bought as a working adult and remains working until death or removal. Verify no breeding work order, gestation, litter, weaning or growth-stage action is exposed or silently accepted for `guardian_dog`, and that attempting one returns a specific rejection rather than creating state. This absence must be intentional and enforced, not an untested gap.

7. **Daily chores: best and worst.** The paid chore `walk_guardian_dogs` is the core management action. Verify `CARE_TASK_SPECS` exposes it with the exact schema, that it binds qualified worker capacity and charges wages once, and that it mutates a persisted state the predation seam consumes (for example patrol coverage or alertness). Best practice walks the dogs regularly alongside the guarded herd; worst practice leaves them unworked, which should weaken their protective effect. Check that a blocked chore is recoverable rather than paid and forgotten.

8. **Products and grading: none by design.** The guardian dog produces **no saleable product** — no meat, milk, eggs, hide or by-product enters inventory, and there is no grade. Verify `livestockSaleGate` and product paths expose no sellable output for this species, that no processor delivery or inventory lot can be minted from a dog, and that the 40000¢/head value never appears as receivable or NAV asset value from a sale. If any product path accepts the species, that is a money-mint finding. This is the single most important identity check in this prompt.

9. **When to sell, cull and price by grade: not applicable.** Because there is no product and no grade, there is no legitimate sale price for a guardian dog. Verify that a sale attempt is rejected with a specific, non-destructive code and that removal from the farm is a disposal or transfer, not a graded sale. Check that aging, injury or ineffectiveness leads to replacement decisions priced at the 40000¢/head acquisition cost, and that `transportWelfare` applies only if a live transfer actually occurs. Report any path that pays cash for a dog as a Critical money-mint defect.

10. **Byproducts and manure.** The dog produces 0.5 kg/day of manure. Verify that this manure is persisted and can re-enter the nutrient cycle with the same setback and once-only credit rules as other livestock manure, or that it is explicitly and safely excluded. Check that a species with no product still has a consistent mass balance — feed in, manure out — and that `assertStateInvariants` catches negative or duplicated manure stock.

11. **Death, disposal and disease failure.** A dead, injured or chronically ill dog must stop protecting and must not become cash. Verify mortality removes the dog from the working count, disposal carries a real cost, and the predation effect is recomputed on the next tick so the protected enterprises immediately face higher losses. Check the rollback path for a chore or control registration attempted with a dead dog, and that `assertStateInvariants` and the ledger reject any receivable for it.

12. **Profit, invariants and repeatability — and proving the predation seam is real.** This is the decisive test of whether the dog is more than a description. Design a controlled, fixed-seed comparison: run the same opening scenario, protected herd and predator pressure with zero dogs and with one to four properly walked dogs, and verify that `predationRisk` and the realized predation losses in the guarded enterprise change in the direction and magnitude the design claims. Confirm the seam is real by tracing that `predationRisk` reads the persisted dog count and working state, that `installPredatorControl` registers the guardian-dog control into that same path, that the reduction reaches the protected herd's mortality and the ledger rather than a notice, and that a dead or unworked dog weakens the effect. Treat a dog that changes no loss figure as an advertised-capability-dead finding. Reconcile the 40000¢/head cost, feed and chore wages against the avoided predation loss, repeat across a second cycle, prove guard paths fail safely, and report technical support and economic viability separately.

## 4. Verify reality against intent in the codebase

Re-derive reality from current code. Start at `TOOL_REGISTRY`, follow `providerVisibleTools`/`exportToolSchemas`, `availableToolsForState`, `validateToolArgs`/`normalizeToolArgKeys`, and `invokeTool`, then trace handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Search for callers of every named helper. Check success and rejection/rollback paths, duplicate registrations, schema parity, caller-controlled economics, units and integer quantities, ID uniqueness, phase/horizon boundaries, and persistence across a tick. Use the current owner of a split or moved symbol rather than assuming an older aggregate file still contains it.

Specifically verify:

- `src/farmbench/catalog/animals.ts#parseAnimalCatalog`, `src/farmbench/catalog/schemas.ts#ANIMAL_IDS` — that `guardian_dog` resolves as a working animal with a 40000¢/head cost and no product definition.
- `src/farmbench/engine/livestock.ts#createLivestockSystem`, `src/farmbench/engine/livestock-constants.ts#HERD_HOUSING_CAPS`, `src/farmbench/tools/livestock/registry-livestock-sales.ts#HERD_CAPACITY_CAPS` — that the 0–4 limit is enforced and that the missing housing entry is handled safely rather than creating an unlimited cap.
- `src/farmbench/engine/livestock-ration.ts#SPECIES_RATIONS`, `src/farmbench/engine/livestock-growth.ts#SPECIES_GROWTH_CURVES`, `src/farmbench/engine/livestock-breeding.ts#BREEDING_WINDOWS` — that the absence of a ration, growth curve and breeding window is deliberate and fails safely rather than crashing or minting state.
- `src/farmbench/engine/care.ts#CARE_TASK_SPECS` — that `walk_guardian_dogs` is exposed with the exact schema, binds labour and mutates a persisted working state.
- `src/farmbench/engine/predation.ts#predationRisk`, `src/farmbench/engine/predation.ts#installPredatorControl` — that the guardian-dog control is registered into the very function that computes predation risk, and that a caller cannot forge the control flag.
- `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance`, `src/farmbench/engine/livestock-welfare.ts#transportWelfare` — that no saleable product or receivable can be minted from a dog.
- `src/farmbench/engine/livestock-health.ts#recordTreatment`, `src/farmbench/engine/livestock-disease.ts#advanceHerdDisease`, `src/farmbench/engine/livestock-welfare.ts#herdWelfare` — that health, treatment and death remove the protective effect on the next tick.
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — that dog cost, manure and the avoided-loss effect on protected enterprises survive the next tick and the year boundary.

## 5. Scope guardrails

Keep scope focused on the guardian dog and the predation seam it governs. Audit the protected herds and flocks only as the measurable downstream effect of the dog's presence; do not audit their full production systems, marketing or breeding here. Do not audit crops, bees, orchard, greenhouse, processing or other working animals except where a dog action directly depends on them. Hired labour is a capacity input, not a management simulation. Do not treat the farmer's home life, family or succession as in scope. If the predation effect is documented but advisory-only or unwired, finding and documenting that gap is the point of the audit, not a failure of the prompt.

## 6. Deliverables

Use one overall verdict: **Fully functional**, **Partially functional**, **Not functional**, or **Not verifiable**. Give separate technical-support and economic results. A source-only audit may establish a defect or an impossibility, but must not claim runtime success.

Write results to `prompt_results/entity-readiness/animals/guardian-dog/` under `prompt_results/`, never to an earlier audit folder. Include a `README.md` index, one document per section-3 stage, `findings-and-fixes.md`, and `verification.md`. Each stage needs an evidence matrix and the complete trace above. Rank findings as Critical (core-loop blocker, state corruption, harness crash or money mint), High (advertised capability dead, materially misleading, economically exploitable or major compliance gap), Medium (partial mechanic, hidden state or material agent friction), or Low (localized schema/document/helper drift). Every finding needs an exact file/symbol fix and a proposed positive and negative regression scenario. Do not modify source, tests, catalogs, configuration or `lat.md/` during the audit.

## Current implementation notes (post-remediation)

New/renamed symbols: `src/farmbench/engine/calibrated-livestock.ts#normalizeCalibratedSpeciesId` is live on the tick path; `src/farmbench/engine/livestock-constants.ts#WELFARE_MINIMUM_STANDARD` is live in health gates; `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents` is consumed by sale tools.
Changed files: `src/farmbench/engine/calibrated-livestock.ts`, `src/farmbench/engine/livestock-constants.ts`, `src/farmbench/engine/species-husbandry.ts`, `src/farmbench/engine/community.ts`, `src/farmbench/engine/livestock-sale-gate.ts`.
Resolved (verified in current source; do not re-report as open):
- GD-03's "no housing cap" premise is refuted: species and housing caps are live and enforced at purchase, so the finding is a brief-level correction, not a missing mechanism.
- Species-id aliases normalise through `normalizeLivestockSpeciesId` (which `normalizeCalibratedSpeciesId` builds on for calibration), and the exported welfare floor is applied by `livestock-health.ts`.
- Procedure-adjusted sale pricing is live rather than a helper without callers.
Remaining caveat: GD-01 (the brief's guardian registration path is stale: current source uses `assign_guardian`, and `predationRisk` ignores legacy `guardian_dog` controls) and GD-02 (`walk_guardian_dogs` is a `SPECIES_CHORES` id, not a `CARE_TASK_SPECS` id) are still open. No runtime probe was performed.
