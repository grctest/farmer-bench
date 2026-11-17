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
- **Scheduler is the single mutation path** for field/livestock operations (`lat.md/scheduler.md`); new operations become work orders rather than side-door state writes.
- **Tests:** unit + property + one golden update if physics/order changes; spec sections only in `lat.md/tests/` with `@lat:` backlinks at implementation time.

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

## Suggested staging

1. **Foundation:** `owner-work-capacity-and-injury` + `delegation-and-supervision` (these gate how all other work gets executed).
2. **Execution depth:** `crop-care-expansion` + `animal-care-expansion` (largest surface; reuse existing systems heavily).
3. **Leverage:** `costed-automation-upgrades` + `infrastructure-and-utilities` + `labour-compliance-and-safety`.
4. **Diversification:** `new-profit-enterprises`.

Each document is self-contained: it states the gap, proposes state/tools/systems/invariants, lists accelerators in `lat.md/` and `src/`, and ends with neutrality, determinism, and test notes.
