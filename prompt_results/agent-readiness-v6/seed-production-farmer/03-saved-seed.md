# Stage 3 - Saved seed

Persona: seed-production farmer. Seed `--seed 1`, ruleset `standard`, default opening scenario, 365-day horizon. Source-verified only; runtime not re-probed.

## Evidence matrix

| Claim | Evidence class | Exact source symbol | Result |
| --- | --- | --- | --- |
| Saved trait seed is blocked | source-verified | `src/farmbench/engine/specialty-contracts.ts#plantingBlocked` (`usedSavedTraitSeed === true`) | Boolean gate |
| Stewardship audit decides fine | source-verified | `specialty-contracts.ts#stewardshipAudit` | `LICENSE_REQUIRED`, fine 50,000 cents |
| Fine constant | source-verified | `specialty-contracts.ts#SAVED_TRAIT_SEED_FINE_CENTS` (50_000) | Published |
| Fine posts to the ledger | source-verified | `specialty-contracts.ts#postStewardshipFine` (fines debit / cash credit) | Real cash |
| Fine is once per lot | source-verified (absence) | `postStewardshipFine` has no once-key or lot id; called with `savedTraitSeed: true` from `src/farmbench/tools/registry-work-order-activation.ts` line 664 and `src/farmbench/tools/registry-work-order-planting.ts` | SP-01 reproduces (F99-02) |
| Caller cannot forge the saved-seed flag? | source-verified | The call sites pass literal `true` after reading `lot.seedLot.traitLicensed === false` | Flag is state-read at these sites, but `postStewardshipFine` itself accepts a caller boolean |
| Planting blocked after breach | source-verified | Call sites return `LICENSE_REQUIRED` without clearing the lot | Blocked until relicensed |

## Trace

- Public tool/action + schema: `plant_field`/`create_work_order`, `activate_work_order`.
- Registration/availability: field_work.
- Handler: planting/activation handlers check `traitLicensed === false`.
- Engine mutation: ledger fine; refusal.
- Scheduler/Night: none for the fine.
- Persisted state/invariants: seed-lot licence flag.
- Observation/alert: `LICENSE_REQUIRED` with reason.
- Ledger/NAV: 50,000 cents to `fines`.
- Repeatability: re-attempting the same blocked plant can post the fine again.

## Gate verdict

Exposed: yes. Reachable: yes. Executed: yes. Effective: yes. Observable: yes. Settled: **no** - not idempotent per lot. Repeatable: yes (too repeatable for the fine).

Stage verdict: partially functional (SP-01 reproduces).
