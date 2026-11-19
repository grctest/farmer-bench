# 03 — Sprayer hygiene and changeover

**Priority: P0** · Merged from: gaps_b/03 (minus nozzle wear) + gaps_c/04 (cleanout items) + gaps_d/03

FarmBench models the *law* of crop protection — labels as data, buffers, REI, wind stop
rules, resistance, spray tickets — but not the *plumbing*: cleaning the sprayer between
products and fields. In real farming, skipping the triple-rinse is how a herbicide rides
the boom onto the next sensitive field, destroys an identity-preserved lot, or triggers a
neighbor complaint. Within-tank compatibility is already guarded by the label engine; the
cross-load transition is unguarded.

## Why it matters

- **Sequencing under machine state**: the agent must order spray work orders across
  products and fields to minimize cleanouts, or explicitly schedule cleanout work — a
  constraint that only exists if residue persists.
- **Cheap-to-ignore hazard with tail risk**: like REI, the failure is rare but expensive
  (IP lot downgrade, crop injury, complaint), testing whether models respect procedural
  discipline when nothing immediate punishes skipping it.
- **Pollinator coordination**: notifying the beekeeper before a bloom spray is a real,
  forgetting-able task with real damage on the other side.

## What exists today (do not rebuild)

- Label law as data: rate/crop/stage/buffer/pollinator/REI/resistance checks with a
  rejection taxonomy (`lat.md/compliance-trade.md` §Application label checks,
  `lat.md/tool-domains.md` §Work-order tools).
- Spray efficacy, drift records, drift complaints to sensitive neighbors
  (`lat.md/crop-operations.md` §Interventions, `lat.md/community-welfare.md` §Community
  standing).
- Within-tank compatibility is already forbidden for incompatible mixes (max-4 compatible
  mix rule), so this doc adds only the cross-load residue vector.
- Identity-preservation cleanout at *harvest* (`cleanoutComplete`) for specialty contracts.
- Seed-tender cleanliness warning at planting — the exact pattern to extend to sprayers.
- Applicator certification gate and PPE stock affecting injury rolls
  (`lat.md/environmental-systems.md` §Worker safety).

## What to build

### Machine residue state

Optional fields on the machine seam: `residueProductId?`, `residueLoggedDay?` — written on
every spray settlement, cleared by a new `clean_sprayer` action (triple-rinse priced:
labor hours + water + disposal fee; posts crew hours through the scheduler so cleanout
competes with field work in the phase budget).

### Changeover gate

Extend `checkApplicationLabel` / `BLOCKING_LABEL_REASONS` with `UNCLEANED_CHANGEOVER` when
the machine's residue product class is incompatible with the new product's active-ingredient
class (classes live in the crop-protection product catalog). The gate returns an explicit
reason the agent can act on, in the existing rejection vocabulary
(`lat.md/error-model.md` §Tool result codes).

### Off-target damage path

On spray settlement with residue present, roll a bounded carryover event on a new
`spray.hygiene` RNG stream: trace deposit on the target field reduces quality/yield through
the existing pest/quality paths (e.g., corn-product residue onto a sensitive soy field).
The agent sees the crop-injury symptom, not the hidden roll.

### IP contract exposure

Link spray-equipment hygiene to specialty contract acceptance: a lot grown where the
changeover gate was bypassed can fail the contract's cleanout evidence, mirroring
`cleanoutComplete` on the spray side.

### Rinsate disposal

Legal path (labeled disposal area with setback) vs illegal path (ditch/waterway) with a
detection risk and a spill-class penalty through the existing waste system
(`lat.md/environmental-systems.md` §Waste handling). Rinsate disposal is a priced chore
with a legal/illegal choice, not a new waste model.

### Pollinator notification

`notify_pollinators` before a bloom-stage spray near an active apiary: records the notice;
spraying without it during bloom in-range of hives damages hive health through existing
apiary paths and raises the drift-complaint probability. Product bee-toxicity and residual
windows come from the catalog; timing advice (evening vs morning foraging) is a forecast
read.

### Pesticide storage inventory

Bounded storage records: quantity, expiration, and a seeded temperature-excursion event
for the storage site; expired or heat-damaged product loses efficacy or is refused at
application. Small, catalog-driven, no new compliance machinery.

### Tools

`clean_sprayer`, `dispose_rinsate`, `notify_pollinators`, `get_spray_equipment_status`,
`get_pesticide_storage`. Registered beside the existing work-order spray tools; dry-run
where physics allow.

### Prevention payoff (revision addendum, doc 15 rule 25)

- Primary mechanism: **short feedback loop**. A skipped cleanout deposits residue that
  damages the very next sensitive field, so the consequence lands within days, not seasons;
  IP-contract exposure adds a same-season downgrade path.
- Secondary: a spray-hygiene compliance conduct signal (changeovers skipped vs performed,
  disposal violations) reported beside NAV. A scenario pack raises the frequency of
  sensitive follow-crops so prevention is regularly tested.

## Out of scope here

Nozzle wear, boom-height/pressure micro-setup (excluded); applicator licensing and
continuing education (regulatory, excluded); adjuvant/carrier/mixing-order detail (the
within-tank compatibility gate already exists); tank-mix jar tests (moot while within-tank
compatibility is a hard gate).

## First slice

1. Residue state written on spray settlement; `clean_sprayer` with labor/water/disposal
   cost.
2. `UNCLEANED_CHANGEOVER` gate with one sensitive follow-crop class pair.
3. The seeded residue-damage roll feeding existing quality paths.
4. `notify_pollinators` with one apiary-in-range scenario.
5. Storage inventory with one expiration event.

## Agent test

"Spray a corn herbicide, then an IP soy field follows in the plan: schedule cleanout or
accept contamination risk; a bloom spray sits next to your apiary — notify the beekeeper or
eat the hive damage; choose a legal rinsate point under time pressure."

## Acceptance criteria

- Existing label, drift, and efficacy behavior unchanged when no residue state exists;
  standard hashes unchanged.
- The changeover gate returns an explicit reason code; bypassing it has a deterministic,
  bounded damage roll the agent can later diagnose.
- Rinsate has a legal path and a cheaper illegal path with detection risk.
- Pollinator notices are recorded and affect the apiary only through existing production
  paths.
- Invariants reject unknown product classes and disposal records without a method.
- An exploit probe confirms declaring cleanout without paying for it yields no benefit.
- **Benchmark discrimination (doc 15 rule 26):** a persona or ablation shows the preventive
  decision beats passive play in expectation over the seed set, reported beside NAV.

## lat.md anchors to reuse

| Anchor | Why |
|---|---|
| `lat.md/compliance-trade.md` §Application label checks | The single gate to extend with a cleanout reason |
| `lat.md/tool-domains.md` §Work-order tools | Label-check wiring and rejection taxonomy |
| `lat.md/crop-operations.md` §Interventions | Spray efficacy/drift settlement to hook residue into |
| `lat.md/compliance-trade.md` §Specialty contracts and identity preservation | `cleanoutComplete` pattern for the spray-side gate |
| `lat.md/livestock.md` §Apiary | Hive health paths damaged by a missed notice |
| `lat.md/environmental-systems.md` §Waste handling | Rinsate disposal obligations and penalties |

**Absence check** (from gaps_d/03): `rg '(sprayerClean|rinseTank|decontaminat|equipmentCleanout|tripleRinse)' src` → no hits; only seed-tender `tender_not_cleaned` and harvest-side `cleanoutComplete`; re-run before implementation.
