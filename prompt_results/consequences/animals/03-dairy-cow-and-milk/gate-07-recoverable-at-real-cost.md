# Gate 7 - Recoverable at real cost

Prompt `03-dairy-cow-and-milk` | Evidence: **source-verified**; no runtime probe.

Trace tuple:

- **Recovery actions**: resume milking cadence, `manage_dairy action=treat_mastitis` (posts
  withdrawal), `milk_test`/SCC diagnostic, `manage_dairy action=cool` (`COOL_TANK_COST_CENTS` 900),
  cooler service (`COOLER_SERVICE_COST_CENTS` 4500), tank cleaning, dump the load, enforce dry-off,
  cull and replace.
- **Once-only guards**: treatment records; one dump per collection; cooler service posts once;
  `createDairyProductSpill`/`cleanDairyProductSpill` once-keyed integer disposal.
- **Residual damage**: SCC history, withdrawal, dumped-lot history and cull records survive.
- **Ledger/NAV**: every paid action posts a balanced entry.

Result: **PASS**.
