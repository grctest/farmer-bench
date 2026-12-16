# Gate 7 - Recoverable at real cost

Prompt `07-swine` | Evidence: **source-verified**; no runtime probe.

Trace tuple:

- **Recovery actions**: thinning, feed/water repair, ration correction, vet/treat, pen cleanup,
  manure removal (`manureHandlingEconomics`), cull/depopulate, disposal.
- **Cost authority**: state prices for feed; chore costs; `MANURE_EQUIPMENT_CENTS_PER_TONNE`
  1100, labour 0.4 h/t, haul 85 cents/t-km; vet fees; processor commission/yardage.
- **Once-only guards**: chore per phase; treatment ids; dose keys; disposal keys; slot ledger.
- **Residual damage**: disease, withdrawal, manure/field liability, grade history.
- **Ledger/NAV**: balanced postings.

Result: **PASS**.
