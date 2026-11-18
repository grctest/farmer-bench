# 07 — Reproductive technology and heat detection

FarmBench has genetics, mating selection, breeding windows and gestation (`lat.md/livestock-systems.md#Genetics and breeding`), but it stops short of the **operational reproductive technologies** that define modern herd management: heat detection, artificial insemination (AI), synchronisation, embryo transfer, and pregnancy diagnosis as timed, skilled, decision-rich tasks.

## Implementation status

**Implemented (v1, advanced portion).** `src/farmbench/engine/advanced-reproduction.ts` adds three paid synchronisation protocols with Night-resolved timed AI, seeded embryo transfer between compatible herds, and pending-AI alerts. Tools: `schedule_sync_protocol`, `transfer_embryo`, `get_advanced_reproduction_status`. See `lat.md/livestock-systems.md#Advanced reproduction` and `tests/unit/engine/advanced-reproduction.test.ts`.

Already implemented before this work: AI via the `breed` action with `semenSku`, `heatDetection`, `conceptionProbability` and service fees, plus `pregnancy_check`. Those were deliberately not duplicated. Still deferred: sexed semen, synchronisation tied to individual cohorts, and advanced sire catalogs.

## What exists today

- `BREEDING_WINDOWS`, `advanceGestation`, `cullValueCents` — `lat.md/livestock-systems.md#Genetics and breeding`.
- `selectMatings`, `selectionIndex`, `inbreedingCoefficient`, `replacementRate`, `DEFAULT_MAX_INBREEDING_PCT` — same section.
- Neonatal care (`giveColostrum`, `COLOSTRUM_WINDOW_DAYS`) — `lat.md/livestock-systems.md#Nutrition and growth`.
- Dystocia risk at calving (`dystociaAtCalving`) — `lat.md/livestock-systems.md#Welfare and husbandry`.
- Detail levels (cohort/individual) with pedigree inbreeding and EPD expression — `lat.md/livestock.md#Detail levels`, `lat.md/livestock-systems.md#Disease and health`.

What is absent is the **decision loop**: observe oestrus, choose sire/strategy, time insemination, confirm pregnancy, and manage the consequences of failure — all under labour, cost and genetic constraints.

## The gap

Real reproductive management requires:

- **Heat detection** — visual observation, activity sensors, and timed AI protocols; detection accuracy is imperfect and directly affects conception.
- **Sire and strategy selection** — choosing between AI sires (with EPDs and price) versus natural service, balancing genetic gain, inbreeding and cost.
- **Synchronisation protocols** — timed insemination schedules with drug costs and handling.
- **Pregnancy diagnosis and rebreeding** — confirming pregnancy, identifying open animals, and deciding whether to rebreed or cull.
- **Embryo transfer and advanced genetics** — a high-cost option for elite animals, with success probabilities and recordkeeping.
- **Timing and labour** — breeding is a short window that competes with field work and needs skilled hands; perfect for the existing scheduler and delegation machinery.
- **Calving management** — monitoring, intervention and neonatal checks, extending the existing `dystociaAtCalving` and `giveColostrum` paths.

## Why it matters for an AI agent

Reproductive management is a *high-value, time-critical, uncertain* decision with compounding long-term consequences: this year's sire choice shapes the herd for years; a missed heat costs a whole production cycle. It tests planning under uncertainty, resource contention (skilled labour vs. field work), and the use of information (sensors, records, EPDs) — core agentic competences the current breeding model does not exercise.

## Implementation sketch

1. **State (`lat.md/state-seams.md#Herds, community, and compliance`, `lat.md/livestock.md#Detail levels`)**: add an optional `reproduction` seam per animal/cohort: oestrus day, detection confidence, protocol schedule, sire assignment, insemination records, pregnancy status and due day, and a bounded breeding history.
2. **Catalog (`lat.md/catalog-loaders.md#Animals, apiary, genetics`)**: extend the genetics catalog with sire listings (EPDs, price per unit, availability) and protocol definitions (synchronisation drugs, timing, success probabilities).
3. **Detection (`lat.md/information-programs.md#Sensors and subscriptions` via `lat.md/information-programs.md#Sensors and subscriptions`)**: reuse sensor/subscription fidelity to model heat-detection accuracy — a paid activity sensor or `observe` upgrade reduces detection error, exactly as soil probes reduce moisture error in `lat.md/land-water.md#Farm utilities` (`sensorIrrigationAdvice`).
4. **Genetics (`lat.md/livestock-systems.md#Genetics and breeding`)**: extend `selectMatings` to consider sire price and detection confidence, and `inbreedingCoefficient` to penalise repeated sire use.
5. **System (`lat.md/livestock-systems.md#Genetics and breeding`)**: add a `reproductionSystem` on a dedicated RNG stream that rolls conception from detection timing, sire fertility and cow condition (`bodyConditionScore` in `lat.md/nutrient-herd-detail.md#Body condition and hazards`), then advances pregnancy and triggers calving/dystocia paths.
6. **Work orders (`lat.md/scheduler.md#Work orders`, `lat.md/scheduler.md#Supervisor hierarchy`)**: `detect_heat`, `inseminate`, `run_sync_protocol`, `pregnancy_check`, `transfer_embryo`, `monitor_calving` — skill-gated, capacity-bound, delegable with instruction grading and verification.
7. **Tools (`lat.md/tool-catalog.md#Field and animals`, `lat.md/tool-plumbing.md#Livestock tools`)**: add actions to `manageLivestockFollowups` or a dedicated `manageReproduction` handler; expose `get_reproduction_status` and sire catalog through `observeToolEntries`.
8. **Scoring (`lat.md/scoring.md#NAV and outcomes`)**: connect conception and calf value to herd NAV and replacement cost; add calibration bands for conception rates and genetic-progress value (`lat.md/validity.md#Calibration and performance`).

## Accelerators

- `lat.md/livestock-systems.md#Genetics and breeding` already implements `selectMatings`, `selectionIndex` and `inbreedingCoefficient` — the decision scaffold exists; only the timed AI/detection layer is missing.
- `lat.md/information-programs.md#Sensors and subscriptions` and `lat.md/land-water.md#Farm utilities` (`sensorIrrigationAdvice`) show how a paid sensor reduces hidden-state error — copy that pattern for heat detection.
- `lat.md/livestock-systems.md#Routine procedures` gives the paid, skill-gated, complication-rolling action pattern for insemination and pregnancy checks.
- `lat.md/livestock-systems.md#Welfare and husbandry` (`dystociaAtCalving`) and `lat.md/livestock-systems.md#Nutrition and growth` (`giveColostrum`) are the existing calving endpoints to extend.

## Acceptance signals

- An agent that invests in heat detection and timely AI achieves higher conception and genetic progress than one that relies on natural service, but pays in sensors, labour and sire fees.
- A missed breeding window produces a measurable next-year production loss, creating a real scheduling trade-off against fieldwork.
- Reproduction state is optional and does not affect standard-rule hashes when absent.
