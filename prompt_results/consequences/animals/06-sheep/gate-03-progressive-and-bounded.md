# Gate 3 - Progressive and bounded

Prompt `06-sheep` | Evidence: **source-verified**; no runtime probe.

Trace tuple:

- **Trigger**: skipped rest, repeated grazing, copper dosing, foot neglect.
- **Engine mutation**: parasite load grows per graze day and decays per rest day with a floor
  (`PARASITE_LOAD_FLOOR` 0.01); copper dose stamps capped at `MAX_COPPER_DOSE_STAMPS` 16 and
  per-head cap 100 with published disclosure; mortality/debt clamps shared.
- **Persisted**: parasite load, dose stamps, withdrawal, lameness, health.
- **Observation**: overgrazing warning, copper outcome tag, condition trend.
- **Recovery**: rest, drench, mineral switch, hoof trim.
- **Ledger/NAV**: vet fees, treatment withdrawal, mortality write-off.

Result: **PASS**.
