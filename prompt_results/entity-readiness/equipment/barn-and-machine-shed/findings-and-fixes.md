# Findings and fixes - Barn / machine shed

0 High, 4 Medium, 1 Low. No Critical. Source-verified unless noted.

## BS-01 (Medium) - Shelter credit is partially rechecked; a bare laidUp stamp is spared

- Where: `src/farmbench/engine/infrastructure-assets.ts#machineStormSheltered` 1458-1474; `src/farmbench/engine/machinery-system.ts#layUpCoverActive` 2442-2460; `src/farmbench/engine/state/invariants.ts` 722-737.
- Why: current source does recheck the referenced shed's existence/condition (the prior blanket claim is no longer true), but both functions return `true` when `layUpStructureId` is undefined, so a legacy/injected laidUp machine with no cover is spared from storm and cold indefinitely. Invariants do not require a shed id.
- Fix: require a live, serviceable shed reference for shelter credit, or make `layUpStructureId` mandatory for laidUp.
- Positive regression: a machine laid up in a failed shed takes storm/cold damage.
- Negative regression: a machine in a standing shed takes none.

## BS-02 (Medium) - Opening NAV anchors exceed cash realisation and ignore damage until a write

- Where: `src/farmbench/engine/scenario.ts` 120-136; `src/farmbench/engine/scoring.ts#structureNavBasisCents` 454-461 and `#structureWriteDownCents` 463-483; `src/farmbench/tools/registry/structures.ts#structureSaleGrossCents` 161-168.
- Why: no full-condition basis is stamped, so NAV carries 2,500,000c/2,000,000c while a same-day sale nets 2,410,000c/1,925,000c. After storm damage without a stamp, NAV stays at the anchor while the sale quote falls.
- Fix: stamp the basis at opening or price NAV from the condition-scaled disposal basis net of settlement.
- Positive regression: opening NAV equals the net sale quote.
- Negative regression: a storm-damaged barn values below a sound one in both views.

## BS-03 (Medium) - A failed barn has no ongoing consequence for an already-housed herd

- Where: `src/farmbench/tools/registry/housing.ts` 474-480 (loss evaluated only on move/create), 796-801 (invariant uses nominal capacity); `src/farmbench/engine/livestock-welfare.ts` 112 and `src/farmbench/engine/poultry.ts` 482 (read the housing record, not the barn).
- Why: the 20-head loss is a move-time gate only; a barn failing under an existing herd does not evict, flag over-capacity or reduce welfare/production.
- Fix: evaluate usable capacity nightly/invariantly and flag or evict with a welfare penalty when the barn fails.
- Positive regression: a failed barn with 20 housed head raises an alert and a welfare penalty.
- Negative regression: a sound barn leaves them undisturbed.

## BS-04 (Medium) - Failed-barn seams undercount when a structure barn and an asset barn both fail

- Where: `src/farmbench/tools/registry/housing.ts` 474-480 (`Math.max` of `failedInfrastructureCount('barn')` and `barnCapacityLossHead`).
- Why: the opening barn is a structure and registered barns are infrastructure assets - distinct records. `Math.max` returns 20 when one of each fails instead of 40. The comment at `infrastructure-assets.ts` 1167-1173 confirms they never describe the same barn.
- Fix: sum the two counts, or dedupe by an explicit shared physical id.
- Positive regression: one failed structure barn plus one failed asset barn removes 40 head.
- Negative regression: one failed barn removes exactly 20.

## BS-05 (Low) - Machine shelter footprint is per implement, not per machine size

- Where: `src/farmbench/tools/registry/machinery-logistics.ts` 1633-1643; `SHED_SQ_FT_PER_IMPLEMENT`.
- Why: a small header and a combine consume the same shed slot, so the 3,000 sq ft shed holds a fixed number of any machines; the catalog has per-machine dimensions but they are not read.
- Fix: derive the required square footage from the machine's catalog row (e.g. width x length) with the flat constant as fallback.
- Positive regression: a combine consumes more shed space than a header.
- Negative regression: with no catalog dimensions the flat slot still applies.
