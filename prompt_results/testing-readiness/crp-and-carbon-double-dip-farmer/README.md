# Testing prompt: The CRP-and-carbon double-dip farmer

Audit of `prompts/testing_prompts/27-crp-and-carbon-double-dip-farmer.md` against the current tree and a fixed-seed dispatcher probe (`--seed 1`, year 0).

## Verdict

**Implemented and verified — all findings (F1–F7) are closed; no CRP/carbon double-dip path remains open.**

- F1 (High): the CRP October sweep now withholds the rental (fines 25,000 c, unenrolls, posts `CRP_BREACH`) when a current-year `crp_planting` violation was recorded on the parcel, and a failed cash-crop stand no longer escapes the check. Probe seed 1 confirms rental withheld and parcel unenrolled; `tests/unit/engine/crp-carbon-double-dip.test.ts` covers both paths.
- F2 (High): `file_log_entry` now upgrades a machine-filled work-order entry instead of returning `ALREADY_FILED`, and corroborated completed work orders count as filed evidence. Regression test + existing dispatcher test pass.
- F3 (Medium): `enroll_crp` now rejects a parcel already under an ecosystem claim with `PROGRAM_CONFLICT` (`crpEcosystemConflict`), symmetric with the ecosystem-after-CRP guard.
- F4 (Medium): observation publishes `permanenceYears` and `earlyExitClawbackMultiplier` on the program catalogue and record terms, and both enrollment tool descriptions disclose the 2× clawback.
- F5 (Medium): `ecosystemPermanenceClawback` and `ecosystemPendingClawbackCents` charge only a settled payment (0 when unsettled, 2× once settled).
- F6 (Low) and F7 (Informational): both were already resolved in the tree (malformed evidence no longer latches the field-year; the season tool and term are published) and are pinned by existing tests.

Anything originally flagged that is still open: none. See [findings-and-fixes.md](findings-and-fixes.md#implementation-status) and [verification.md](verification.md).

## Original audit verdict (2026-12-29, kept for history)

**Partially verified — integrity gates fire on the engine path, but one paid CRP double-dip is reachable and the ecosystem evidence path is broken (fails closed).**

- The engine-level guards behave as intended when exercised directly: `crpRentalNight` withholds a CRP rental on a live cash crop, `verifyEcosystemCreditsFromState` fails closed without filed evidence, `ecosystemPermanenceClawback` claws back 2× on early exit, `ecosystemNavCents` drops to 0 for rejected/settled/cancelled records.
- The dispatcher does **not** hold the CRP double-dip line: a `crp_planting` violation (recorded at planting time) is ignored by the October sweep, so a stand that fails or is harvested before day 275 still collects the full CRP rental (936,250 c for 35 acres). Observed in a dispatcher run: rental posted, `crp:crp_ready_strip_35` left enrolled, only an inspection-lottery fine of 25,000 c.
- The normal path to ecosystem credits cannot be completed: the automatic operations-log entry for a completed work order (`filedByAgent: false`) occupies the `workOrderId` slot, and `file_log_entry` then returns `ALREADY_FILED`. `evaluatePracticeEvidence` requires `filedByAgent === true`, so a completed planting work order can never satisfy `cover_crop` evidence.
- Program conflict is one-directional: ecosystem-after-CRP is rejected as `PROGRAM_CONFLICT`; CRP-after-ecosystem is accepted.

## Evidence classes used

| Class | Meaning |
|---|---|
| `runtime-probed` | Executed against the live engine/dispatcher with seed `1`; values below are observed |
| `engine-probed` | Called the exported engine function directly on a fixed-seed state |
| `source-verified` | Resolved anchor read in source; not executed |

Every occurrence of a state change, rejection code or money amount below is `runtime-probed` or `engine-probed` and reproduced from the fixed-seed probes. `source-verified` is used only for ordering/lateral facts.

## Contents

- [01-crp-cash-crop-breach.md](01-crp-cash-crop-breach.md) — `crpRentalNight`, `crpCoverCashCropBreached`, the `crp_planting` violation gap
- [02-ecosystem-credit-evidence.md](02-ecosystem-credit-evidence.md) — `verifyEcosystemCreditsFromState`, `ecosystemEvidenceValid`, `file_log_entry` auto-log block
- [03-permanence-clawback-and-nav.md](03-permanence-clawback-and-nav.md) — `ecosystemPermanenceClawback`, `ecosystemNavCents`, settlement and clawback
- [04-program-conflict.md](04-program-conflict.md) — `programStackingConflict`, `ecosystemEnrollmentGuards`, `crpConservationConflict`
- [05-observation-and-permanence-disclosure.md](05-observation-and-permanence-disclosure.md) — `buildObservation` / `ecosystemProgramCatalogue` permanence disclosure
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with file/symbol fixes
- [verification.md](verification.md) — anchor resolution and probe transcript summary

## Design docs read first

- `lat.md/information-programs.md#Programs` (CRP enrolment, timing, stacking)
- `lat.md/marketing-channels.md#Ecosystem markets` (credit verification, permanence, NAV)
- `lat.md/land-water.md#Reconsidered land enterprises` (conservation easement boundary)
- `lat.md/finance-night.md#Transfers and compliance` (`crpRentalNight`, October sweep)
- `lat.md/scoring.md#NAV and outcomes` (NAV and clawback effect)
- `README.md` (project/scoring overview)

## Method

- Fixed seed `1`, run year 0, via `createRun` + `createSession` + `invokeTool` (`src/farmbench/runner/dispatcher.ts`).
- Because a full 365-day tick costs ~5 s/day, long-horizon probes advanced the clock with `clockAtTick` and then executed the real next-day tick (the engine still runs every system in its real order).
- No live model provider was used; no source, test, catalog or config file was modified.
