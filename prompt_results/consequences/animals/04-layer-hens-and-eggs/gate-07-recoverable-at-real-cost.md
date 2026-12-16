# Gate 7 - Recoverable at real cost

Prompt `04-layer-hens-and-eggs` | Evidence: **source-verified**; no runtime probe.

Trace tuple:

- **Recovery actions**: restore feed/water; paid chores (`SPECIES_CHORES`: brooder 900c/7d,
  litter 1400c/14d, collection 700c/1d, mortality pickup 1200c/7d); collection; thinning;
  treatment/vaccination; standstill; depopulation with `DEPOPULATION_INDEMNITY_RATE`.
- **Once-only guards**: one chore claim per phase; `collect_eggs` books accrual once; depopulation
  is explicit (`head` or `all: true`).
- **Residual damage**: litter/health history, contamination, disease and quarantine remain.
- **Ledger/NAV**: balanced postings; indemnity posts once.

Result: **PASS**.
