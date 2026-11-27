# Stage 7 — Sale and profit

Verdict: **Not verifiable** from source alone.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `sell_spot`, `sell_direct`, `sign_marketing_contract` — one registration each (source-verified) |
| Reachable | Pass | Graded inventory lot, market channel and standing gates (source-verified) |
| Executed | Pass | `settledLotPriceCents` (`market-sale-paths.ts:205`) derives price from catalog/grade/state (source-verified) |
| Effective | Pass | `sellLivestockProduct` rejects caller prices; crop outlets post cash/receivables once (source-verified) |
| Observable/recoverable | Pass | `get_observation`, `get_value_of_information`, notices (source-verified) |
| Settled/durable | Pass | `postLedgerEntry` balances and `scoreFarmRun` includes inventory/NAV (source-verified) |
| Repeatable/economical | Not verifiable | Sensor/subscription/imagery/trial/scout/intervention costs not reconciled to a profitable persona-year; no fixed-seed run |

## Trace

Harvest through `harvest_field` creates graded lots; `sell_spot`/`sell_direct`/`sign_marketing_contract` settle through `market-sale-paths.ts#settledLotPriceCents`, which derives price from catalog and state rather than caller labels. The information costs are real cash postings (`buy_sensor`, `subscribe`, `scout_field`, `run_strip_trial`, imagery/releases), but no settlement path credits observation precision, and strip estimates are unavailable in-season. No fixed-seed 365-day persona run was performed, so no claim is made that information spending pays. No runtime probe was run.
