# Stage 7: profit

**Verdict:** Not verifiable.

## Evidence matrix

| Claim | Public tool / action | Exposed / reachable | Handler -> engine mutation | Scheduler / Night caller | Persisted state / invariant | Observation / alert | Ledger / NAV settlement | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|
| Service/assist/neonatal costs | manage_livestock actions | vet/cash ledger postings | `postLedgerEntry` | n/a | balanced ledger | n/a | cash once | ledger.ts:141 | source-verified |
| Surviving head to NAV | sell_product, herd reads | `livestockNavValueCents` | `scoreFarmRun` | n/a | herd value bucket | n/a | dual-basis NAV | zone-observability.ts:304, scoring.ts:968 | source-verified |
| Second cycle and year boundary | end_day / year rollover | clock tools | `assertLivestock`, `assertStateInvariants` | fixed system order | births/pedigree survive | n/a | scoreFarmRun | invariants-livestock.ts:299 | source-verified |
| Persona A/B | n/a | No managed-vs-neglected reproduction A/B | n/a | n/a | n/a | n/a | committed reference unprofitable seeds 1–3 | README.md:3 | committed-artifact |

## Complete source trace

Managed reproduction changes head count, herd value and vet/cash postings, and a second cycle is possible when the species window fits inside 365 days (e.g. ewe 147 days). Year-boundary births are structurally checked. No managed-versus-neglected A/B is published, so profitability for this narrow chain is not verifiable from source.

## Stage findings

- No finding ID: persona profitability unproven.

## Evidence class note

All rows are **source-verified** against current `src/farmbench` unless a cell says **committed-artifact** or **historical**. No dispatcher probe was run for this audit (**runtime behavior not re-probed**).

Return to [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md)
