# Gate 7 - Recoverable at real cost

Prompt `05-broilers` | Evidence: **source-verified**; no runtime probe.

Trace tuple:

- **Recovery actions**: thinning, water restore, phase-ration correction, litter/brooder chores,
  heat mitigation, treatment with withdrawal, mortality pickup, depopulation, disposal.
- **Cost authority**: `SPECIES_CHORES` prices; feed from state; treatment/vet fees; processor
  fees (`AUCTION_BASE_COMMISSION_BPS`, yardage).
- **Once-only guards**: per-phase chore claim; treatment ids; disposal keys; slot keys.
- **Residual damage**: FCR/grade history, withdrawal, disease, mortality debt remain.
- **Ledger/NAV**: balanced postings.

Result: **PASS**.
