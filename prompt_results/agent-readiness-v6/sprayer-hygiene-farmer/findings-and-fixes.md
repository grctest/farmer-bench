# Findings and fixes - sprayer hygiene

Config: seed 1 (no run), `realism_v1`, `standard`, 365 days.

## H-36-1 - High - Pollinator notice accepts an apiary id that does not exist

- **Evidence (SV):** `src/farmbench/engine/sprayer-hygiene.ts#notifyPollinators` (lines 771-800) checks `UNKNOWN_FIELD` for the field and the notice cap, then writes `apiaryId` verbatim into `PollinatorNoticeRecord` with `costCents: 0`. No lookup of colonies or apiary state occurs, and `#pollinatorNoticeActive` later treats the record as coverage.
- **Impact:** an agent can manufacture pollinator coverage for any field without owning a colony or paying anything. Prior note H-36-1 reproduces.
- **Fix:** resolve `apiaryId` against `state.apiary` colonies (and the field's proximity/bloom window), refuse unknown ids with `UNKNOWN_APIARY` and `enablingTool: manage_bees`, and derive the notice cost from the apiary contract.
- **Positive regression:** notify with a real colony in bloom nearby creates one notice and the later bloom-spray outcome reads it.
- **Negative regression:** an invented apiary id is refused and no notice is written.

## H-36-2 - High - Stored pesticide accepts a caller unit cost and is unlinked from real inventory

- **Evidence (SV):** `src/farmbench/engine/sprayer-hygiene.ts#inventoryPesticide` takes optional `unitCostCentsPerL`; it rejects only negative/non-finite values, so `0` is accepted, and it records storage without consuming any input-market pesticide lot. The default is `PESTICIDE_STORAGE_CENTS_PER_L`. Storage is what `#storageEfficacyFactor` later treats as available product.
- **Impact:** spray stock can be created for free, decoupled from purchase and inventory truth. Prior note H-36-2 reproduces.
- **Fix:** require the product to come from a real inventory lot (transfer quantity from `state.inventory`), derive cost from that lot's book value, and refuse an empty source with `NO_PESTICIDE_INVENTORY` and `enablingTool: order_input`.
- **Positive regression:** moving 20 L from a purchased lot reduces the lot by 20 L and records 20 L in storage at its book cost.
- **Negative regression:** a zero-cost or over-quantity request is refused and no storage record appears.

## F36-02 - Medium - An unregistered sprayer skips the changeover gate

- **Evidence (SV):** `src/farmbench/engine/sprayer-hygiene.ts#changeoverReason` reads `hygieneFor(state)?.machines.find(...)`; when the machine is not registered it returns `undefined`, and `src/farmbench/tools/registry-work-orders.ts:1865` then treats the load as compatible.
- **Impact:** hygiene is opt-in, so the advertised cross-load residue gate silently does not apply until the agent registers the machine.
- **Fix:** when the farm has a hygiene seam and the machine is absent, return `SPRAYER_NOT_REGISTERED` with `enablingTool: manage_sprayer register` rather than passing.
- **Positive regression:** a registered sprayer with an incompatible prior mode is refused.
- **Negative regression:** an unregistered machine is refused with the registration tool, never silently allowed.

## F36-03 - Medium - Production efficacy reads the field roll-up while contamination is per machine

- **Evidence (SV):** `contaminationFactor(state, fieldId, machineId)` is written and cleared per machine/field (line 344), while the efficacy path at line 892 multiplies by `(1 - contaminationFactor(...))` for the resolved field and machine. The prompt's prior note reports that production efficacy still reads the field roll-up.
- **Impact:** cleaning one sprayer may not restore efficacy attributed to another machine's field contamination, or the reverse; the agent cannot tell which machine is responsible.
- **Fix:** have the efficacy path read the exact bound machine's factor and publish per-machine contamination in the result.
- **Positive regression:** cleaning machine M restores M's efficacy while N's remains debited.
- **Negative regression:** a clean machine on a contaminated field is not debited twice.
