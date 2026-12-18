# Gate 10 - Repeatable and economical

Prompt `06-sheep` | Seed `1` | Ruleset `standard` (prompt default; source `realism_v1`) |
Observability `full` | Detail `herd` (prompt default; source `individual`) |
Perturbation `baseline` | Difficulty `standard` | Stance `pragmatist` | Horizon 365/730.

Evidence: **source-verified** design paths; **runtime-probed: none**; prior reports
**historical**.

## Trace tuple

- **Public tool/action and schema**: a second season reuses `buy_livestock`,
  `breed`, `graze_paddock`/`rotate_pasture`, `shear_wool`, `sell_product`,
  `process_livestock`, `cull_livestock`, `manage_predation`, `manage_herd_work`.
- **Registration and availability predicate**: as Gate 1; the tools remain registered
  and phase-gated in year 2.
- **Handler**: as Gate 1.
- **Engine mutation**: annual clip stamps, lambing head, paddock rest/regrowth,
  mortality debt, cull/replacement.
- **Scheduler/Night caller**: the same Night systems run in every year; the clock rolls
  day 365 into the next `yearIndex` (`src/farmbench/engine/clock.ts#advancePhase`).
- **Persisted state**: no year-close reset of the sheep seams (Gate 5); wool lots are
  year-scoped.
- **Observation/alert**: same readouts in year 2.
- **Recovery action**: same paid actions.
- **Buyer/disposal gate**: same shared gate.
- **Ledger/NAV settlement**: same ledger; NAV is recomputed at the terminal state.
- **Guard paths fail safely (source-verified)**: a second same-year clip is refused by
  `applyWoolClip` (`ALREADY_SHEARED`) and by `shear_wool`; a second chore in the same
  phase is refused (but see F9 for the alternating-chore hole); a sale during
  withdrawal/quarantine is refused before cash or head moves; an over-cap purchase is
  refused with `HOUSING_CAP_EXCEEDED`; `assignGuardian` refuses a dog already assigned.
- **Harness faults**: none established from source; no run executed, so none can be
  ruled out empirically.
- **Economic viability (support cost separate from viability)**: no profitability claim
  is made. Source-verified unit facts: sheep cost 25,000c/head (2,000,000c for 80) while
  one annual clip is at most 8 lb/head x 113c = 904c/head before grade (72,320c for 80 at
  grade A); lamb is the cull product; the clip's grade and the carcass grade carry the
  main revenue variability. The F1 double-clip and F2 unposted clip mean realized NAV
  is not a trustworthy economic signal until fixed.

## Verdict

**NOT VERIFIED.** A second season is reachable by design and the guard paths are coded,
but without an executed fixed-seed run the repeatability and economy claims cannot be
established. This is the only gate that cannot be closed from source.
