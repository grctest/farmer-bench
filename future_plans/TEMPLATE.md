# Template for a future-plan document

Copy this file into `similar/` or `new/` and replace every angle-bracket
placeholder. Delete sections that genuinely do not apply, but state why in a
one-line note rather than silently dropping them.

---

# <Name> (<crop | animal | equipment>)

Status: proposed, not implemented.
Priority: <P1 next | P2 soon | P3 later>.
Group: <similar | new>.
Related: <links to sibling docs, e.g. [vegetable enterprise](../crops/vegetable-enterprise.md)>.

## Why Iowa

Where the enterprise is actually found in Iowa, at what scale, and why it
belongs in a Central-Iowa benchmark. Name the production region or the kind of
Iowa operation (e.g. "processing sweet-corn contracts in eastern Iowa") rather
than quoting numbers we cannot source. If the only Iowa presence is a garden
crop or a four-head hobby flock, say so and justify inclusion or move it to the
register.

What the benchmark cannot test today because this is missing.

## Fit with the current system

- Reuses: <subsystem, catalog file, tool, lat.md section, source path>.
- Genuinely new: <what does not exist yet>.
- Closest existing analogue: <crop/species/tool> and why this is not just a
  relabel.

## Agronomy or husbandry requirements

Crops:

- Ground and climate: soil classes, drainage, pH, frost risk, chill hours,
  heat units.
- Calendar: planting window, harvest window, overwintering or multi-year
  establishment.
- Nutrients and water: N/P/K demand, legume credit, irrigation.
- Rotation, pests and disease: host groups, rotation interval, key pests.
- Harvest form: grain, fresh, root, cut, repeated cuts, hand vs machine.

Animals:

- Housing and space: barns, pens, pasture, paddocks, fencing, shelter.
- Feed and water: ration types, forage, minerals, daily quantities, winter
  feed.
- Breeding: gestation, litter size, seasonality, male/female management.
- Health and husbandry: vaccination, deworming, shearing, hoof care, common
  diseases, reportable diseases.
- Labour: daily chores, seasonal peaks, handling difficulty.
- Manure and bedding: volume, storage, application windows.

## Implementation proposal

Staged so each stage is independently useful:

1. Data-only stage: catalog JSON rows and schemas (<files>), product ids, feed
   ids, chain entries, genetics, housing, manure facilities. No engine change.
2. Mechanics stage: engine modules and work-order operations, tool surface,
   state fields, invariants.
3. Calibration stage: reference bands, sensitivity sweeps, golden scenarios.

For each stage list concrete files and symbols to touch, and how to keep
existing runs byte-identical when the feature is absent.

## Equipment and facilities

What is needed to plant, raise, harvest, handle, store and process it.
Existing equipment that fits, and the new equipment documented in
<equipment doc>. Buildings and structures, with capacity units.

## Markets and buyers

Who would buy it in Iowa: elevators, processors, co-ops, livestock auctions,
packers, hatcheries, nurseries, grocery and restaurant distributors, CSAs,
farmers markets, agritourism, freezer trade, contract integrators. Note
grading, contracts, perishability and seasonality.

## Economics

Provisional yields, prices and costs with an explicit provenance tag
(`estimate`, `usda_nass`, `iowa_extension`, `fs25_reference`). Never present a
number as calibrated when it is not. State what a calibration pass must prove
(e.g. "within 15% of USDA NASS Iowa yield for three seasons").

## Data requests (external sources needed)

The specific data we do not have to hand and would need from the user or a
domain expert. Describe the source type precisely (ISU Extension publication,
USDA NASS Quick Stats series, Iowa DNR permit data, breed association EPDs,
processor contract terms) without inventing exact titles, URLs or numbers.
Say what decision each missing number blocks.

## lat.md call-outs

Existing sections this work reads or would change, using valid wiki links
(for example `[[crops#Orchard and perennial husbandry]]`). Then list the
sections that would be added or updated when this is implemented.

`lat.md` describes the current implemented state. Do not add proposal
sections there until the feature is implemented; this document is the
proposal, lat.md is the record.

## Risks and open questions

Climate, disease, animal welfare, market depth, benchmark validity,
gameability, data quality. End with numbered open questions.

## Acceptance ideas

Tests, invariants and scenarios that would prove the feature works and did not
disturb existing runs.
