# Stage 4 — Husbandry (v4)

**Works.** Discipline records, dystocia risk, shearing relief and gentle routine procedures remain wired into the Night tick and are exposed through `husbandry_task`, `register_species_detail`, `perform_species_chore`, `shear_wool` and `manage_herd_work`. Care-ledger scoring feeds `careScore` (`engine/livestock-welfare.ts:133-140`), and bedding freshness feeds `beddingScore` (`:113-121`). Routine procedures keep a bounded 20-record ring with a clean-history score (`engine/routine-husbandry.ts`, covered by `tests/unit/engine/v3-livestock-fixes.test.ts:277-299`).

**Residual.** The welfare benefit is still led via care timestamps and health delta (`engine/care.ts:273-335`); see Stage 2 for the feed/water reserve gap. No NEW or REGRESSED husbandry defect was found in v4. Source-verified, runtime not re-probed.
