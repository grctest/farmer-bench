# Gap 03 — Sprayer decontamination and crop-protection equipment hygiene

**Priority: P0** · Kind: operational hygiene

FarmBench models the *law* of crop protection beautifully — labels as data, buffers, REI,
wind ceilings, resistance rotation, spray tickets with stop rules — and even grades
behind-the-machine spray cards. What it does not model is the *plumbing*: cleaning the sprayer
between products and between fields. In real farming, skipping the triple-rinse is how a
herbicide carries on the boom onto the next sensitive field, destroys an identity-preserved
lot, or triggers a neighbor complaint. Verified absent: no sprayer cleanout/rinse/decontam
handlers in `src/` (the only equipment-hygiene mechanic is the seed tender: a
`tender_not_cleaned` contamination warning at planting).

## What exists today (do not rebuild)

- Label law as data: rate/crop-stage/buffer/pollinator/REI/resistance checks with a rejection
  taxonomy (`lat.md/compliance-trade.md` §Application label checks,
  `lat.md/tool-domains.md` §Work-order tools).
- Spray setup physics: nozzle/pressure/boom/water-volume effects, streaky setup, drift
  records, drift complaints to sensitive neighbors (`lat.md/crop-operations.md` §Interventions,
  `lat.md/community-welfare.md` §Community standing).
- Applicator certification gate (`sprayer_applicator`) at activation, WPS handling
  (`lat.md/environmental-systems.md` §Worker safety).
- Resistance compounding from same-mode repeats (`lat.md/precision-agronomy.md` §Pest pressure).
- Soil herbicide carryover decay — chemistry in *soil*, not on *steel*
  (`lat.md/crops.md` §Soil).
- Identity-preservation cleanout at *harvest* (`cleanoutComplete`) for specialty contracts
  (`lat.md/compliance-trade.md` §Specialty contracts).
- Seed-tender cleanliness warning at planting — the pattern to extend to sprayers
  (source: `tools/registry-work-order-planting.ts`, `engine/crop-completion.ts`).
- Behind-the-machine checks including `spray_card` with priced rework findings
  (source: `tools/registry/scheduler.ts`).

## What is missing

1. **Tank/boom cleanout state.** Machines carry no `lastProductId` / `cleanedAt` residue, so
   spraying Product A then Product B in the same phase has zero changeover cost or risk —
   while the label system already forbids incompatible tank mixes *within* a tank load
   (`lat.md/tool-domains.md` §Work-order tools mentions max 4 compatible mixes), the
   cross-load transition is unguarded.
2. **Off-target residue damage.** No mechanism where an uncleaned boom deposits trace
   herbicide onto the next field/zone (e.g. corn → soy sensitive carryover within a season),
   complementing the existing soil-carryover model with an *equipment* vector.
3. **Specialty/IP contract exposure from spray hygiene.** `cleanoutComplete` gates harvest
   cleanout, but nothing links spray equipment hygiene to IP-lot acceptance — a missed
   connection for identity-preserved contracts (`lat.md/compliance-trade.md` §Specialty
   contracts).
4. **Wash-water/rinse disposal.** No disposal point, cost, or violation for rinsate (the
   waste system covers spills and dead stock, not routine rinsate —
   `lat.md/environmental-systems.md` §Waste handling).
5. **Cleanout labor time.** Real changeovers cost 20–60 minutes of crew time; none of it
   consumes capacity, so agents never weigh cleanout time against the phase round budget.

## Why this matters for agentic evaluation

- **Sequencing under hidden state**: the agent must order spray work orders across products
  and fields to minimize cleanouts, or explicitly schedule cleanout work — a constraint that
  only exists if residue persists. This stresses multi-step planning with machine state the
  observation must expose (or deliberately hide, under observability levels —
  `lat.md/providers.md` §Fidelity and perturbation).
- **Cheap-to-ignore hazard with tail risk**: like REI and label checks, the failure mode is
  rare but expensive (IP lot downgrade, complaint, resistance-like compounding), which tests
  whether models respect procedural discipline when nothing immediate punishes skipping it.
- **Extends existing gates rather than inventing new ones**: label-check taxonomy, spray
  tickets, and verification checks already exist; cleanout is a new reason code in an old
  system.

## Implementation sketch

- **Machine state**: optional fields on the machine seam: `residueProductId?: string`,
  `residueLoggedDay?: number` — written on every spray settlement, cleared by a new
  `clean_sprayer` action (triple-rinse priced: labor hours + water + disposal fee).
- **Gate**: extend `checkApplicationLabel`/`BLOCKING_LABEL_REASONS` with
  `UNCLEANED_CHANGEOVER` when `residueProductId` is incompatible with the new product's
  active ingredient class (product class lives in the crop-protection catalog —
  `lat.md/catalog-domains.md` §Products).
- **Damage path**: on spray settlement with residue present, roll a small `spray.hygiene`
  RNG-stream event depositing a bounded carryover factor on the target that feeds the
  existing pest/quality path (`lat.md/precision-agronomy.md` §Pest pressure,
  `lat.md/crops.md` §Yield and harvest).
- **Time cost**: cleanout posts crew hours through the scheduler capacity model
  (`lat.md/scheduler.md` §Capacity) so it competes with other work.
- **Observation**: residue state visible in machinery/observation reads, plus a
  `spray_hygiene` alert kind; wash-water disposal due notices flow through the waste system.
- **Tests**: spec sections with `@lat:` backlinks (`lat.md/testing.md`); confirm seed-tender
  style warnings and standard no-op hash stability when no spray occurs
  (`lat.md/testing.md` §Golden runs).

## Lat.md anchors to reuse

| Anchor | Why |
|---|---|
| `lat.md/compliance-trade.md` §Application label checks | The single gate to extend with a cleanout reason |
| `lat.md/tool-domains.md` §Work-order tools | Label-check wiring and rejection taxonomy |
| `lat.md/crop-operations.md` §Interventions | Spray efficacy/drift settlement to hook residue into |
| `lat.md/machinery-labor.md` §Machinery wear | Machine seam, repair/downtime cost patterns |
| `lat.md/environmental-systems.md` §Waste handling | Rinsate disposal obligations and penalties |
| `lat.md/community-welfare.md` §Community standing | Complaint kinds already include crop damage |

**Absence check**: `rg '(sprayerClean|rinseTank|decontaminat|equipmentCleanout|tripleRinse)' src/*.ts` → no hits; only seed-tender `tender_not_cleaned` and specialty harvest `cleanoutComplete`.
