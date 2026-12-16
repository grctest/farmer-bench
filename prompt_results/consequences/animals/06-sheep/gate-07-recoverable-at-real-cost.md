# Gate 7 - Recoverable at real cost

Prompt `06-sheep` | Evidence: **source-verified**; no runtime probe.

Trace tuple:

- **Recovery actions**: graze/rest rotation, `hoof_check` (1600c/60d), `parasite_check`
  (1800c/45d), sheep-mineral switch, vet/drench/treatment, cull, annual shear.
- **Cost authority**: `SPECIES_CHORES`, `HERD_WORK_KINDS` (hoof trim 3000c/4h, drench 2000c/3h),
  mineral prices from catalog, vet fees.
- **Once-only guards**: one chore claim per phase; annual shear guard
  (`woolLastShearYearIndex` + lot-id check); dose stamp keys.
- **Residual damage**: parasite load, copper stamps/withdrawal, fleece grade history.
- **Ledger/NAV**: balanced postings; wool lot value.

Result: **PASS**.
