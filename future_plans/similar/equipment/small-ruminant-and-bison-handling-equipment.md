# Small-ruminant and bison handling equipment (equipment)

Status: proposed, not implemented.
Priority: P3.
Group: similar.
Related: [meat goats](../animals/meat-goats.md), [rabbits](../animals/rabbits.md), [bison](../animals/bison.md), and the planned [dairy-goat equipment](../../new/equipment/dairy-goat-equipment.md).

## Why Iowa

Iowa has a real meat-goat sector, 4-H and commercial rabbit breeders, several bison ranches, and a growing dairy-goat presence. Every one of those enterprises is constrained by handling: goats escape cattle fencing, rabbits are not chute animals at all, and bison are large, fast and dangerous enough that cattle equipment is unsafe rather than merely awkward.

What the benchmark cannot test today: the capital and safety cost of handling, why a producer buys a hydraulic squeeze instead of a headgate, or how fencing specs change predator and escape losses. The animal documents add the species; this document adds the equipment that makes their husbandry procedures real.

## Fit with the current system

- Reuses: `engine/routine-husbandry.ts#ROUTINE_PROCEDURES` (dehorn, castrate, tag, hoof trim, dental), `engine/herd-work.ts#HERD_WORK_KINDS` (hoof trim, weigh/draft, drench), the small-ruminant chores `hoof_check` and `parasite_check` (`engine/species-husbandry.ts#SPECIES_CHORES`), pen and pasture housing, and the existing trailer/truck haul paths.
- Genuinely new: goat, rabbit and bison handling rows; `handle_livestock`, `weigh_livestock`, `crush_livestock` and `drive_posts` capabilities; fence materials as inputs or construct tasks; and a facility gate on routine procedures and herd-work complication.
- Closest existing analogue: the milking parlor as a yard-only specialist facility and the skid-loader attachments as rated implements. Not a relabel: a chute gates animal restraint rather than milk, and bison handling is a safety-certified operation rather than a dairy chore.
- Why cattle equipment does not fit: goats slip through cattle panels and under gates, and a cattle headgate can injure or kill them; rabbits are handled by hand in hutches; bison are taller and heavier than cattle, can clear a 6 ft fence, and panic in a visible alley, so they need taller solid sides, a hydraulic squeeze and a loading chute built for their height and speed.

## Agronomy or husbandry requirements

This is an equipment family, so this section records the husbandry it serves.

- Goats: sturdy woven-wire perimeter with an electric offset, kidding pens, a milking or hoof-trim stand, disbudding and tattoo gear, and a scale for weight-class selling.
- Rabbits: hutches or colony pens with resting boards, nest boxes, a processing area and transport crates; heat is a bigger constraint than handling.
- Bison: 6-8 ft perimeter fencing, a round pen, a solid-sided alley, a hydraulic squeeze and a loading chute; handling is done in small groups with the flight zone respected.
- Labour and manure: goat hoof trimming and drenching are one- or two-person jobs; bison work needs a crew and a certified operator. Manure and bedding follow the existing livestock rules.

## Implementation proposal

1. Data-only stage (`catalog/data/equipment.json`):
   - Rows: `goat_handling_chute`, `goat_hoof_trim_stand`, `goat_milking_stand`, `disbudding_box`, `rabbit_hutch_bank`, `rabbit_processing_station`, `livestock_scale_platform`, `bison_working_chute`, `bison_hydraulic_squeeze`, `bison_loading_chute`, `bison_trailer` and `post_driver_attachment` (loader, `construct`).
   - Fence materials (woven wire, high-tensile, pipe panels, energizer) as input products or as part of a `construct` fence task.
   - All rows `specialist` except the post driver, with `estimate`/`low` provenance and `crop_scope: []`.
2. Mechanics stage:
   - `catalog/equipment.ts#EQUIPMENT_OPERATIONS`: add `handle_livestock`, `weigh_livestock`, `crush_livestock` and `drive_posts`. `engine/application-constraints.ts#CONSTRUCT_SUB_TASKS` gains `drive_posts` so the post driver is a rated attachment, not a generic bucket.
   - `engine/routine-husbandry.ts`: a chute or squeeze reduces the complication rate for dehorning, castration, tagging, hoof trim and dental work, and a bison procedure is refused without a hydraulic squeeze.
   - `engine/herd-work.ts`: a scale makes weigh/draft sessions cheaper or more accurate; a chute reduces the crew hours a hoof-trim session needs.
   - Tool surface: `buy_machine`, `create_housing`, `manage_herd_work`, `manage_livestock`; no new tool family required. Fence building is a `construct` work order, trailer moves reuse `haul`, and restraint is a direct herd action.
3. Calibration stage: complication rates with and without facilities, crew hours per head, and fence failure rates against Iowa extension budgets.

Existing runs stay byte-identical because no starting-fleet or default herd references these rows.

## Equipment and facilities

All capacities and prices are `estimate`.

- Goat chute: adjustable squeeze for one to two goats, low thousands. Hoof-trim and milking stands: one goat, hundreds each. Disbudding box: one kid, tens to low hundreds.
- Rabbit hutch bank: eight to twelve holes, hundreds to low thousands. Rabbit processing station: a few dozen rabbits per session, low hundreds.
- Platform scale: cattle/goat/bison variants, hundreds to low thousands.
- Bison working chute: tall solid-sided alley, thousands. Hydraulic squeeze: the single most expensive item, tens of thousands. Loading chute and round-pen panels: thousands. Bison trailer: heavy-duty gooseneck, tens of thousands.
- Fencing: woven wire plus electric for goats; high-tensile plus pipe for bison. Costs are per foot and must come from a supplier, not this document.

## Markets and buyers

Equipment comes from livestock-equipment dealers, farm-supply stores, used auctions and custom fabricators. The enterprises sell through sale barns, ethnic and Halal processors, direct freezer trade, 4-H shows and bison processors. Bison handling gear is often shared or hired with the processor or a neighbour, which is a contractor-capacity question.

## Economics

Provisional (`estimate`): handling capital dominates the small-flock goat budget, while bison handling can exceed the value of a small herd. The benchmark should show diminishing returns: a squeeze is not worth it for six goats, and a hydraulic chute is not worth it for three bison. A calibration pass must prove procedure complication and crew hours fall within a plausible band and that no herd earns a risk-free premium by owning one cheap stand.

## Data requests (external sources needed)

- ISU Extension sheep and goat budgets, and small-scale bison budgets if any.
- USDA NASS Iowa goat inventory and sales series.
- Fencing cost standards from NRCS or extension publications (per foot, per post, plus energizer).
- Bison handling guidance from the bison association and a processor or vet who works bison.
- Breed association EPDs and weight bands for Boer/Kiko goats and bison.
- Custom-exempt and inspected processor rules for small ruminants and bison.

Each missing number blocks a calibration claim.

## lat.md call-outs

Existing:

- `[[catalog#Catalog bundle]]`
- `[[catalog-domains#Operations catalogs]]`
- `[[livestock-systems#Housing and grazing]]`
- `[[livestock-systems#Routine procedures]]`
- `[[livestock-systems#Herd-work days]]`
- `[[livestock-systems#Species-specific husbandry]]`
- `[[machinery-labor#Machinery wear]]`
- `[[machinery-labor#Contractor capacity]]`
- `[[scheduler#Work orders]]`

When implemented, update those sections with a handling-facility note. Do not edit lat.md before implementation.

## Risks and open questions

- Bison handling is dangerous; a benchmark must not reward solo handling of a bull with a cheap chute.
- Animal welfare: restraint time and squeeze pressure are real welfare inputs, not just labour savers.
- Fencing is a long-lived asset that a run may never amortise, and bison/goat equipment prices are thin and dealer-specific.

1. Are handling facilities machines in `equipment.json`, or structures built with `build_structure`?
2. Should the chute gate the procedure outright, or only change complication risk and hours?
3. Do goats need new `ROUTINE_PROCEDURES` entries, or do the sheep entries cover them?
4. Is a shared bison chute a contractor booking rather than an owned asset?
5. How is fence condition modelled: a structure, an input, or a construct order with a post driver?

## Acceptance ideas

- Adding the rows leaves every existing opening and golden run byte-identical.
- A bison dehorning or castration is refused without a hydraulic squeeze.
- With a chute installed, the complication roll and crew hours for a goat hoof trim both fall within their published bands.
- A fence failure can be repaired through a construct order with the post driver, and cannot be repaired with a bucket.
- Weight-class sale prices still follow the weighed session, not a caller argument.
