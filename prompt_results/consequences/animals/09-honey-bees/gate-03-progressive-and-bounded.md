# Gate 3 - Progressive and bounded

Prompt `09-honey-bees` | Evidence: **source-verified**; no runtime probe.

Trace tuple:

- **Trigger**: mite load above threshold, dearth, winter feed deficit, queenless weeks.
- **Engine mutation**: mite health debit per tick with a threshold and recovery; dearth grace 28
  ticks with 0.25 health/tick; winter starvation health per tick with grace; population loss
  bounded per tick; season curve `apiary-quality.ts#varroaSeasonFactor`.
- **Persisted**: mite, health, population, reserves, taint.
- **Observation**: mite warning names the damage gate and `manage_bees action:treat`.
- **Recovery**: paid treatment respecting withdrawal, feed, requeen.
- **Ledger/NAV**: treatment/feed cost, colony value decline.

Result: **PASS**.
