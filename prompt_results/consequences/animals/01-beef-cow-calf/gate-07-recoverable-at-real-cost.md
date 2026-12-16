# Gate 7 - Recoverable at real cost

Prompt `01-beef-cow-calf` | Evidence: **source-verified**; no runtime probe authorized.

Trace tuple:

- **Recovery actions**: `manage_livestock action=feed|water|drench|treat...`;
  `perform_species_chore` (hoof/parasite checks, mortality pickup); `schedule_health_programme`
  and `run_herd_diagnostic`; `call_vet`; `manage_livestock action=assist_birth`;
  colostrum through `src/farmbench/engine/livestock-nutrition.ts#giveColostrum`;
  `clean_incident`/`remove_manure` paid actions; render/compost/bury disposal.
- **Cost authority**: chore prices in `src/farmbench/engine/species-husbandry.ts#SPECIES_CHORES`;
  health-task prices in `src/farmbench/engine/herd-health-programme.ts#HEALTH_TASKS`;
  disposal charge in `livestock-husbandry.ts#disposalCompoundCharge`; vet/procedure fees post
  from the freshly posted ledger.
- **Once-only guards**: treatment records are keyed, `performSpeciesChore` allows one claim per
  phase, disposal is guarded by `disposalCompoundedMovementIds`.
- **Residual damage**: recovery restores bounded health/condition; it does not erase disease
  history, withdrawal, cull history or mortality debt.
- **Ledger/NAV**: every paid action posts a balanced ledger entry (`postLedgerEntry`).

Result: **PASS** - recovery is paid, bounded and does not silently restore full value.
