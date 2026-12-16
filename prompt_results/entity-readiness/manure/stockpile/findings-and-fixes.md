# Findings and fixes: manure stockpile

Evidence: source-verified. No runtime probe. No Critical/High defect was found for the stockpile itself.

## F-01 (Low) Invariant hardcodes collection caps

- Where: `src/farmbench/engine/state/manure-invariants.ts#assertManureStorageMassConservation`.
- Why it matters: the 12/12/24 literals can drift from `manure-storage.ts:111-113`.
- Fix: import and assert the exported cap constants.
- Positive regression: a state at the exported caps validates.
- Negative regression: one over the exported cap is rejected.

## F-02 (Low) No field-scout read of facility fill or days-to-full

- Where: scouting observation; facility state `src/farmbench/engine/manure-storage.ts`.
- Why it matters: overflow risk is only inferable from status tools.
- Fix: add a manure-storage scout row with `levelKg`, `capacityKg` and days-to-full.
- Positive regression: a near-full stockpile shows days-to-full.
- Negative regression: an empty stockpile shows full headroom.
