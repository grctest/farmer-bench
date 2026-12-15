# Farmed deer and elk (animal)

Status: proposed, not implemented.
Priority: P3.
Group: new.
Related: [cervid-handling-equipment.md](../equipment/cervid-handling-equipment.md).

## Why Iowa

Iowa has a regulated farmed-cervid sector: elk and deer behind high fence for
venison, antler, breeding stock and hunting preserves, licensed by the Iowa DNR
and IDALS with CWD, TB and brucellosis surveillance, movement permits and herd
certification. The farms are few and small but capital-heavy in fencing and
handling, exercising animals behind a tall barrier, a disease regime that can
seize a herd, and revenue split between meat, antler and hunt fees. What the benchmark cannot test today: a high-fence
species whose escape is a regulatory event, a CWD quarantine, an on-farm
customer harvest, and a live-harvested byproduct (antler).

## Fit with the current system

- Reuses herd state and breeding (`engine/livestock.ts`,
  `engine/livestock-breeding.ts`, `[[livestock#Herds]]`), pasture rotation
  (`AU_PER_HEAD_BY_SPECIES`), carcass processing
  (`engine/livestock-processing.ts`), reportable standstill
  (`engine/livestock-reportable.ts#orderStandstill`), movement certificates
  (`engine/livestock-movements.ts#issueMovementCertificate`) and agritourism
  pricing (`AGRITOURISM_OFFERINGS`).
- Genuinely new: `elk` and `farm_deer` ids in `ANIMAL_IDS`
  (`catalog/schemas.ts`), a high-fence housing kind, a CWD certification and
  quarantine subsystem, a hunt-preserve offering, and live antler harvest.

Closest analogue: bison for large-herd handling, beef cow-calf for breeding.
Not a relabel: cervids clear livestock fence, panic in open alleys, shed and
regrow antlers, and one CWD positive can quarantine the herd.

## Agronomy or husbandry requirements

- Housing, feed and water: 8-10 ft perimeter fence, internal paddocks, a
  solid-alley handling facility with drop-floor or hydraulic squeeze, winter
  shelter; pasture and browse in season, hay in winter, cervid mineral,
  freeze-protected water. Elk bulls are dangerous in the rut.
- Breeding and health: seasonal breeders with spring calving/fawn, annual
  antler growth and shed, live velvet harvest under restraint; TB and
  brucellosis testing, CWD surveillance and harvest testing, fence checks,
  hoof care, and capture myopathy from over-handling.
- Labour and manure: daily feed and fence checks, seasonal testing and
  sorting, hunter guiding, harvest and field dressing; most manure stays on
  pasture, the rest stored like feedlot manure.

## Implementation proposal

This is a `new/` item because a hunt preserve and CWD certification are new
state seams; existing runs stay byte-identical because no opening herd uses a
cervid and the CWD seam is omitted until a herd is enrolled.

1. Data-only stage:
   - `catalog/schemas.ts`: add `elk` and `farm_deer` to `ANIMAL_IDS`;
     `animals.json`: two rows (high-fence pasture and handling barn, forage plus
     cervid mineral, venison/antler products, cycle, daily feed/water/manure)
     and `facility_cervid_handling_barn`; `products/livestock.json`: `venison`,
     `hard-antler`, `velvet-antler`, `cervid-breeding-stock`;
     `products/feed.json`: `cervid-mineral`; `genetics`: elk and deer rows; a
     `hunting-preserve` chain entry.
2. Mechanics stage:
   - `engine/livestock-constants.ts`: `HERD_HOUSING_CAPS.elk` and
     `.farm_deer`, mirrored in the buy-side caps in
     `tools/livestock/registry-livestock-sales.ts`; `engine/housing.ts`
     gains a `high_fence` kind with a fence-condition invariant so a failed
     fence is an escape event, not cosmetic.
   - New `engine/cervid.ts`, persisted through `ExtendedSystemsState` like the
     poultry seam: certification status (enrolled, monitored, quarantined),
     test records, movement permits, velvet-harvest records and hunt bookings;
     `engine/livestock-reportable.ts` treats CWD as a reportable that triggers
     herd quarantine and standstill.
   - `engine/diversified-enterprises.ts#AGRITOURISM_OFFERINGS`: a hunt-preserve
     offering whose settlement removes one animal through `removeHeadAndValue`
     and posts the hunt fee plus processing;
     `engine/animal-enterprises.ts#CULL_PRODUCT_BY_SPECIES` gains venison
     entries.
3. Calibration stage: stocking rate, feed, fertility, antler and hunt economics.

## Equipment and facilities

- 8-10 ft high fence, gates, corral panels, a solid alley and cervid squeeze
  chute (drop-floor or hydraulic for elk); flags, blindfolds, scale, tagging
  and testing gear, darting kit, antler saw and velvet kit, cooler and freezer
  space, walk-in processing.

Details and planned catalog rows: [cervid-handling-equipment.md](../equipment/cervid-handling-equipment.md).

## Markets and buyers

- USDA-inspected processors and direct freezer trade for venison; antler
  buyers on grade and weight; hunt-preserve customers; breeding-stock sales.
  Venison is frozen or chilled, hunts concentrate in fall, and a CWD
  quarantine shuts every outlet at once.

## Economics

Provisional only (`estimate`): purchase price per head, fence capital per acre,
winter feed, conception and weaning rate, venison yield and price, antler
weight and price, hunt fee, CWD testing cost and quarantine loss. Calibration
must use USDA NASS farmed-cervid data, Iowa DNR/IDALS rules, processor terms
and antler reports, proving the meat, antler and hunt legs are each visible
while a CWD quarantine is a real hit.

## Data requests (external sources needed)

- USDA NASS farmed-cervid inventory and value series for Iowa, if published.
- Iowa DNR and IDALS cervid-farm licensing, CWD herd certification,
  movement-permit and hunting-preserve rules; USDA APHIS CWD program standards
  and TB/brucellosis testing requirements.
- Antler price reports and velvet standards from a cervid association, Iowa
  processor terms for venison, and ISU Extension or association budgets.

## lat.md call-outs

Existing: `[[livestock#Herds]]`, `[[livestock-systems#Housing and grazing]]`,
`[[livestock-systems#Disease and health]]`, `[[livestock-systems#Movement, processing, and reportables]]`,
`[[livestock-systems#Genetics and breeding]]`, `[[livestock-systems#Welfare and husbandry]]`,
`[[events-markets#Markets and prices]]`, `[[marketing-channels#Direct channels]]`,
`[[enterprise-economics#Ancillary income]]`, `[[catalog#Catalog bundle]]`.

When implemented, update those sections with a cervid note on the high-fence
kind, CWD quarantine and the hunt-preserve offering; do not edit lat.md first.

## Risks and open questions

- CWD is the defining risk: a positive test can quarantine or depopulate a
  herd, and the benchmark must not make that free.
- Fence failure means escape, neighbour liability and a regulatory incident;
  handling injuries and sedation welfare are real constraints, the antler
  market is thin and volatile, and hunting preserves are seasonal.

1. Are elk and deer one `cervid` species with variants, or two ids?
2. Is the hunt preserve a new enterprise type or an agritourism offering, and
   does CWD reuse the reportable standstill or need its own state machine?


## Acceptance ideas

- Adding the cervid rows leaves every opening and golden run byte-identical.
- A cervid herd cannot escape through a tool argument while the fence is
  intact, and a failed fence creates a priced escape incident.
- A CWD-positive test quarantines the herd, blocks movement and sale, and the
  indemnity path responds.
- A hunt-preserve booking removes exactly one animal, posts the fee plus
  processing, and cannot repeat for the same animal; velvet harvest needs
  restraint and a withdrawal record before antler sale, and housing caps,
  winter feed and CWD invariants hold across a 200-seed sweep.
