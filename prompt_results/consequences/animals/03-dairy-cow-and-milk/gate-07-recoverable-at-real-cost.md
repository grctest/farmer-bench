# Gate 7 - Recoverable at real cost

**Verdict: Pass.** Milking cadence, udder treatment, diagnostic, cooler service, tank cool-down, CIP, dry-off and cull/replace are reachable, bounded and charged once.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action and schema | `manage_livestock action=collect/treat/dry_off/milk_screen`; `manage_dairy action=cool_tank/service_cooler/treat_mastitis/clean_spill/repair_fire/bind_tank`; `schedule_health_programme`/`run_herd_diagnostic`; `manage_livestock action=sell` |
| Registration/availability predicate | Dairy herd; cash; phase; active case/incident for paid recovery |
| Handler | `manage_dairy` handlers (`animal-care.ts:1909+`), `treatLivestock`, `dryOffLivestock` |
| Engine mutation | `tankTempC`, `cooler`, `mastitis`, `scc`, `treatments`, `incident`, `lactationDay`, head/value on cull |
| Scheduler/Night caller | Tool posts; tick reads later |
| Persisted state | Cooler seam, treatment records, incident residual history, lactation day |
| Observation/alert | Status fields and notices |
| Recovery action | See costs |
| Buyer/disposal gate | Withdrawal persists after treatment |
| Ledger/NAV settlement | `utilities`/`repairs`/`veterinary` debit, `cash` credit; once-keys per phase |
| Exact source symbol | `coolerForHerdWithTank` (`dairy-operations.ts:624`), `COOLER_SERVICE_COST_CENTS = 4_500` (`:298`), `COOL_TANK_COST_CENTS = 900` (`:300`), `cleanDairyProductSpill` (`:1772`) |
| Evidence class | source-verified |

## Recovery economics

| Action | Cost | Effect | Once-only |
|---|---|---|---|
| Resume milking | labour/wages | Restores daily collection; missed yield is not repaid | Session per day |
| `service_cooler` | 4,500 cents | Installs cooler capacity sized to ambient, marks working | Per herd/action |
| `cool_tank` | 900 cents | Sets tank to 3 C immediately | Per action |
| `treat_mastitis` | vet fee 8,000 cents | Clears cases, lowers SCC to baseline, posts withdrawal (96 h / 16 ticks) | Ledger once-key per herd/year/day/phase |
| `clean_spill`/`repair_fire` | 600 cents/point | Consumes severity with 25% residual history | Ledger once-key per phase |
| `dry_off` | feed saved | Closes lactation at day 305; refuses before 200 days | Per lactation |
| Cull and replace | sale gate + replacement price (lactation premium from persisted state) | Removes the cow; replacement is a paid purchase | Head removed once |

Residual damage persists: treatment records are append-only, SCC history and cull class remain, and the withdrawal clock keeps blocking sale after treatment.
