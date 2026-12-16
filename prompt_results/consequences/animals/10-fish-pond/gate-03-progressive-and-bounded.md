# Gate 3 - Progressive and bounded

Prompt `10-fish-pond` | Evidence: **source-verified**; no runtime probe.

Trace tuple:

- **Trigger**: repeated skipped care, over-ration, drought, oxygen crash, disease.
- **Engine mutation**: daily mortality
  `FISH_DAILY_MORTALITY_RATE * (1 + stress)` where stress is bounded by health, hot/dry,
  resource shortage and disease; survival clamped at 40% minimum; growth capped at
  `FISH_GROWTH_DAYS`; oxygen clamped 0..100; disease pressure clamped 0..100; structure wear
  capped at 10 points/Night.
- **Persisted**: survival, health, growth, oxygen, disease, condition, debt.
- **Observation**: alerts at published thresholds.
- **Recovery**: paid actions reduce stress, not history.
- **Ledger/NAV**: disposal debt posts nightly per deaths x 5 cents.

Result: **PASS**.
