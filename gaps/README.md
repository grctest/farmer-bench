# Simulation gap proposals

This folder holds **proposals for future work**, not implemented functionality. Per `AGENTS.md`, proposals and hypothetical designs stay outside `lat.md/`; when any of these are implemented, the implemented state is recorded in `lat.md/` and validated with `lat check`.

The question this benchmark is testing is narrow and important:

> Can an AI help run a farm and give a farmer good instructions?

Everything here is judged against that question. The simulation should be **rich inside the three interactive phases plus Night** — enough real work, consequences, and tradeoffs that an agent's planning quality is what separates a good run from a bad one — without drifting into a life simulator.

## Scope rules agreed for this program

1. **Single farmer, no household model.** We assume one operator with no family, no spouse/children labour pool, no `plan_succession`, no estate plan, no generational handover, no inheritance. Everything in `lat.md/community-welfare.md#Succession` and the `householdDrawCentsPerDay` family-finance framing is out of scope. If the docs already removed the ownership-transfer seam (Plan 29 Batch 6), leave it removed.
2. **If it is not work on the farm, it is out of scope.** Owner state is modelled only where it changes what farm work can be done (work capacity, injury, fatigue) — not as a general wellbeing/life simulation.
3. **Anything that can yield profit this year is in scope.** This is the boundary for new enterprises: annual or seasonal cash flows qualify; multi-decade ones do not.
4. **Skip what the docs already exclude.** Explicitly out: hunting leases, conservation/utility easements, water-quality trading credits (`lat.md/land-water.md#Leases`), exchange-traded brokerage (`lat.md/marketing-channels.md#Forward contracts and collections`), synthetic-N threshold enforcement, and forestry/timber (too long to grow). Do not re-propose these.
5. **Solar/wind field conversion is explicitly in scope.** If the AI judges that converting a field to energy production beats farming it, that decision must be possible and correctly settled.
6. **No cheating / no oracle.** The external agent may compute its own plans and budgets freely. The in-simulation "professional advice" tools (`get_crop_guide`, `advisorAdvice`, `get_corn_mrtn_n_rate_band`, `get_soybean_nitrogen_guidance`, `get_advice`) may return only what a real farmer could learn: catalog data, on-farm history, published guides, and skill-limited forecasts. They must never reveal true hidden state, future weather, or realized yield.

## Cross-cutting rules every proposal must respect

These come from `lat.md/design-decisions.md`, `lat.md/simulation.md`, `lat.md/validity.md`, and `lat.md/validity-evidence.md`:

- **Determinism:** new stochastic draws need their own stream in `RNG_STREAMS` (`src/farmbench/core/rng.ts`), addressed by seed/stream/day/phase/index. No wall-clock.
- **Comparability / hash stability:** standard runs must stay legacy-identical. New state lives in optional seams behind data presence or the `realism_v1` ruleset (`lat.md/architecture.md#Rulesets and comparability`, `lat.md/state-model.md`). New systems join `CANONICAL_SYSTEM_ORDER` and `standardSystemNames` deliberately, with golden review.
- **Immutable state + invariants:** new seams get their own validator under `assertStateInvariants` (`lat.md/invariants.md`), with bounded IDs, non-negative safe-integer sweeps, and no catalog references (`assertNoCatalogReferences`).
- **Neutral scoring:** a new mechanic affects score only through real economics (ledger postings, yield, loss, NAV). No direct score bonus for "using" the feature, and no free profit — the exploit bots and dominance gate (`lat.md/validity.md#Exploits, metamorphic, and counterfactual`) must still pass. Dual-basis NAV must still reconcile.
- **Tool discipline:** one registration per tool in a domain group (`lat.md/tool-domains.md`), phase-gated via `toolsForPhase`, dry-run where it mutates, canonical result codes, and bounded payloads. Observations must not leak operator/secret state (`lat.md/tools.md#Observations`).
- **Scheduler is the single mutation path** for field/livestock operations (`lat.md/scheduler.md`); new operations become work orders rather than side-door state writes. Adding a work-order operation means extending both `WORK_ORDER_OPERATIONS` and the `WorkOrderEffectData` union, then threading zone commits through `applyProportionalFieldEffect`/`zoneFactor`.
- **Catalog data contract:** every new constant, price band, species, or equipment spec enters a versioned catalog JSON file with a TypeBox schema, passes `validateCatalogValue` and `catalog_lint.ts`, and is covered by `SOURCE_REGISTER` / `PROVISIONAL_REGISTER` (`lat.md/catalog-domains.md#Registers and realism data`). A new catalog changes `hashCatalogBundle`, which is expected and visible in provenance — but unsourced values fail `assertSourceRegister`.
- **Ledger reuse:** post against existing `CHART_OF_ACCOUNTS` where possible (`cash`, `equipment`, `structures`, `crop_sales`, `other_income`, expense lines). Extending the chart is a deliberate golden-review change because it alters `createLedgerState` and every balance sheet.
- **Tool/context budget:** each new tool adds to the provider prompt surface and context window. Respect `MAX_OBSERVED_NOTICES` (100), `discoverObservationChars`, `MAX_TOOL_CALLS_PER_ROUND`, `MAX_ARGS_BYTES`, `MAX_TOOL_RESULT_BYTES`, and the dry-run domain list (`DRY_RUN_DOMAINS`). Prefer extending an existing `get_*` readout over adding a near-duplicate.
- **Performance budgets:** new tick work and observation projections consume `PERFORMANCE_BUDGETS` (`lat.md/validity.md#Calibration and performance`); heavy per-asset loops must be bounded and measured.
- **Optional enterprise seams:** new enterprises activate from state presence via `hasDomain`/`activeDomains`/`domainCapabilityMap`/`assertDomainCapabilities` (`lat.md/state-model.md#Active domains`), never from config flags, so standard runs stay byte-identical.
- **Tests:** unit + property + one golden update if physics/order changes; spec sections only in `lat.md/tests/` with `@lat:` backlinks at implementation time. New modules must be wired or `check-orphan-modules`/`check-unused-exports` will catch them.

## Documents

| Document | Gap it closes |
| --- | --- |
| [owner-work-capacity-and-injury.md](owner-work-capacity-and-injury.md) | Dangerous instructions can injure the farmer; capacity drops; the AI must work around it (wait, hire at a premium, delegate, re-scope). |
| [delegation-and-supervision.md](delegation-and-supervision.md) | An org chart built by hiring from a one-person start: `[farmer → hands]` or `[farmer → foremen → hands]`, plus per-task external experts (vet/contractor/specialist). Two-way assignment, bounded autonomy, review gates, and delegated work orders on the same scheduler. Rich behaviour inside three phases. |
| [costed-automation-upgrades.md](costed-automation-upgrades.md) | Real, capital-costed automation with labour/consistency/failure tradeoffs — a late-stage upgrade, never a free default; automated milking still needs hands. |
| [crop-care-expansion.md](crop-care-expansion.md) | Tillage systems, cover crops, biological control, specialty post-harvest, protected cultivation, sensor-driven irrigation/fertigation/VRI, and per-field crop plans/budgets without an oracle. |
| [animal-care-expansion.md](animal-care-expansion.md) | Routine husbandry procedures, vet calls, predation control, birth intervention, poultry/eggs, wool marketing, and aquaculture. |
| [infrastructure-and-utilities.md](infrastructure-and-utilities.md) | Full condition/repair inventory for fences, barns, silos, wells/pumps and power backup, with outage consequences for cold chain and automation. |
| [labour-compliance-and-safety.md](labour-compliance-and-safety.md) | Seasonal/minimum-wage/overtime/H-2A compliance, PPE, heat and ergonomic injury — framed as farm-work safety, not life simulation. |
| [new-profit-enterprises.md](new-profit-enterprises.md) | Agritourism, on-farm solar/wind, and biogas — this-year profit enterprises, including field conversion to energy. |
| [AUDIT-NOTES.md](AUDIT-NOTES.md) | Verified existing seams the proposals must extend rather than replace, plus corrections found in the 2026-11 audit (owner injury, task assignments, automation rules, tillage/cover crops, worker roles). |

## Suggested staging

1. **Foundation:** `owner-work-capacity-and-injury` + `delegation-and-supervision` (these gate how all other work gets executed).
2. **Execution depth:** `crop-care-expansion` + `animal-care-expansion` (largest surface; reuse existing systems heavily).
3. **Leverage:** `costed-automation-upgrades` + `infrastructure-and-utilities` + `labour-compliance-and-safety`.
4. **Diversification:** `new-profit-enterprises`.

Each document is self-contained: it states the gap, proposes state/tools/systems/invariants, lists accelerators in `lat.md/` and `src/`, and ends with an implementation guide plus neutrality, determinism, and test notes.

## Implementation playbook (shared by every doc)

Use this as the working checklist; each document's **Implementation guide** then lists the specific files and functions to touch.

### 1. Read before you build

- Open the `lat.md/` sections named in the doc's *Where to start* block, then the `src/` modules they link. The docs name the invariant each module must preserve.
- Read `lat.md/design-decisions.md` (determinism, comparability, immutability, hash order) and `lat.md/simulation.md#Tick ordering` before touching state or systems.
- Read `lat.md/state-model.md` + `lat.md/state-seams.md` + `lat.md/invariants.md` before adding a seam.

### 2. Build in this order

1. **Seam and types** — optional field(s) on `ExtendedFarmSystems` or a domain record, with absent keys canonically omitted (`lat.md/state-model.md#Core and extensions`).
2. **Invariants** — a focused validator module called from `assertStateInvariants` (`lat.md/invariants.md`); closed enums, bounded counters, no catalog references (`assertNoCatalogReferences`).
3. **Catalog** — versioned JSON + TypeBox schema + loader; cover `SOURCE_REGISTER`/`PROVISIONAL_REGISTER` and pass `catalog_lint.ts` (`lat.md/catalog-domains.md`, `lat.md/catalog-loaders.md`).
4. **Pure engine functions** — keep physics pure and time-free so they can be property-tested; thread seed/clock explicitly.
5. **Phase/system wiring** — add to `CANONICAL_SYSTEM_ORDER` + `standardSystemNames` only if it must tick; otherwise run inside an existing system. Never reorder existing systems (`lat.md/design-decisions.md#Hash order`).
6. **Tools** — one registration in a domain group, phase-gated, dry-run where mutating, canonical result codes (`lat.md/tool-domains.md`).
7. **Observation** — extend an existing `get_*` readout before adding a new one; cap notices (`lat.md/tools.md#Observations`).
8. **Tests + golden** — unit, property, and a golden update only if physics/order changes (`lat.md/testing.md#Golden runs`).
9. **lat.md documentation** — once implemented, record the implemented state (not the proposal) under the right `lat.md/` sections with `@lat:` code backlinks; run `lat check`.

### 3. Comparability checklist (do not skip)

- Standard runs must stay byte-identical: gate new physics behind data presence or `realism_v1` (`lat.md/architecture.md#Rulesets and comparability`).
- New stochastic draws: add a distinct `RNG_STREAMS` entry and address by seed/stream/day/phase/index (`lat.md/simulation.md#Determinism`).
- Any state shape change is a **golden review**: update fixtures with the golden-update trailer and a changelog comparability note.
- Re-run the exploit/dominance suite and dual-basis NAV reconciliation (`lat.md/validity.md#Exploits, metamorphic, and counterfactual`, `lat.md/scoring.md#NAV and outcomes`).

### 4. Definition of done

A change is done when: the seam validates, the catalog lints with sources, the new action is reachable only through a phase-gated registered tool, the effect posts to the ledger, `get_*` observation shows what a real farmer would know, deterministic replay matches, the golden/exploit/performance gates pass, and `lat.md/` describes the implemented behaviour with `lat check` green.

### 5. Common pitfalls

- **Duplicating an existing seam** (see `AUDIT-NOTES.md`); extend what is there.
- **Leaking hidden truth** through advice or observation — the capability/secret scans must pass.
- **Free money**: any mechanic that creates profit without cost is an exploit; price capital, labour, and risk.
- **Context bloat**: every new tool adds prompt bytes; prefer extending readouts and respect `MAX_TOOL_CALLS_PER_ROUND`/`MAX_ARGS_BYTES`.
- **Unbounded loops**: per-asset/per-animal work must respect the `PERFORMANCE_BUDGETS` and existing record caps.
