# Findings and fixes: manure pit

Evidence: source-verified. No runtime probe. No Critical/High defect was found for the pit itself.

## F-01 (Low) Invariant hardcodes collection caps

- Where: `src/farmbench/engine/state/manure-invariants.ts#assertManureStorageMassConservation` (caps 12 facilities / 12 windrows / 24 hauls).
- Why it matters: changing `MAX_MANURE_FACILITIES`, `MAX_COMPOST_WINDROWS` or `MAX_MANURE_HAULS` in `manure-storage.ts:111-113` silently desynchronises validation.
- Fix: import and assert the exported cap constants instead of literals.
- Positive regression: a state at the exported caps validates.
- Negative regression: a state one over the exported cap is rejected, and a cap change is picked up without editing the invariant.

## F-02 (Low) No field-scout read of facility fill or days-to-full

- Where: scouting observation (`src/farmbench/engine/scouting.ts`; `lat.md/precision-agronomy.md#Scouting`); facility data lives in `manure-storage.ts`.
- Why it matters: an agent must infer overflow risk from status tools rather than a scout read, contrary to the entity's observation stage.
- Fix: add a manure-storage focus or field-scout row that reports `levelKg`, `capacityKg` and days-to-full at `dailyManureKg`.
- Positive regression: a near-full pit shows days-to-full.
- Negative regression: an empty pit shows full headroom.
