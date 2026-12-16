# Findings and fixes: compost windrow

Evidence: source-verified. No runtime probe.

## F-01 (Medium) Turn labour is deferred to cure and never paid if the pile is not cured

- Where: `src/farmbench/engine/manure-storage.ts#turnCompost` (`:936-978`, `costCents: 0`, `labourHours` accumulated) and the cure transition (`:651-675`, charges `labourHours × COMPOST_LABOUR_CENTS_PER_HOUR`).
- Why it matters: three turns of 1.5h are unpaid until a 60-day cure completes; an abandoned windrow owes no wages, and the turn result reports zero cost.
- Fix: post turn labour at each turn (or book it as an accrued wage liability) and have cure charge only the 2 cure hours.
- Positive regression: each turn debits labour for 1.5h.
- Negative regression: an uncured windrow still carries its accrued liability; curing does not charge the turns twice.

## F-02 (Low) A windrow is a separate collection, not a storage kind

- Where: `MANURE_STORAGE_KINDS` (`manure-storage.ts:89-93`) versus the windrow collection (`:862`).
- Why it matters: the stage text asks to verify `MANURE_STORAGE_KINDS` loads a compost entry; it does not, and `get_mmp_status` exposes windrows only through the storage seam.
- Fix: document the windrow as a distinct bounded collection, or add a `compost` kind if the model expects one.
- Positive regression: the docs and the readout name the same collection.
- Negative regression: no code path treats a windrow as a pit/lagoon/stockpile.

## F-03 (Low) No dated late-turn penalty

- Where: `turnCompost` (`:936-978`).
- Why it matters: the compliance stage expects a specific dated penalty for a missed deadline; the only consequence is that the pile never cures.
- Fix: add a cure deadline from `builtDay` + `COMPOST_CURE_DAYS` and a notice/penalty when turns are overdue.
- Positive regression: an overdue windrow emits a dated notice with `turnCompost` as the enabling tool.
- Negative regression: an on-schedule windrow emits nothing.

## F-04 (Low) Invariant hardcodes collection caps

- Where: `src/farmbench/engine/state/manure-invariants.ts#assertManureStorageMassConservation`.
- Fix: assert the exported caps from `manure-storage.ts:111-113`.
- Positive regression: a state at the exported caps validates.
- Negative regression: one over the cap is rejected.

## F-05 (Low) No field-scout facility read

- Where: scouting observation.
- Fix: add a manure/compost scout row with windrow turn count, age and cure state.
- Positive regression: a curing windrow shows its remaining days.
- Negative regression: an empty compost area shows none.
