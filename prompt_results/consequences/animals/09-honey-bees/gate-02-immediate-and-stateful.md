# Gate 2 - Immediate and stateful

Prompt `09-honey-bees` | Evidence: **source-verified**; no runtime probe.

Trace tuple:

- **Tool/action**: withhold syrup, skip mite treatment, ignore queen failure, place near spray.
- **Engine mutation**: `src/farmbench/engine/bees.ts#updateColony` applies mite health debit above
  the threshold, forage/dearth health changes and population change;
  `settleApiaryWinterAndStorage` settles winter deficit/starvation, smoke taint and honey storage.
- **Persisted**: health, population, miteLevel, syrup reserve, queen status, taint, honey grade.
- **Observation**: `apiaryAlerts`, `get_apiary_quality` projection.
- **Recovery**: feed, treat, requeen.
- **Ledger/NAV**: feed/treatment costs; colony value.

Result: **PASS**.
