# Gate 10 — Repeatable and economical

**Verdict: Pass with caveat.**

A second feedlot batch is reachable after the first is sold/processed, and guard paths fail
safely (no cash/head move on refusal). Support cost (implementation work) is separate from
economic viability.

| Aspect | Evidence | Evidence class |
|---|---|---|
| Second batch on one farm | `buy_livestock` checks `currentHead + head > cap` first; a herd sold to 0 head is spliced out of `state.livestock` so a new `buy_livestock` gets a fresh id from `allocateHerdId` | `source-verified` |
| Restock onto an existing herd | `buyLivestockFromSales` finds an existing feedlot herd, appends head, `appendHerdMovement(kind:'purchase')`; starter feed/water reserve added to herd | `source-verified` |
| Retired herd stamps | `migrateRetiredHerdStamps` copies active quarantine/withdrawal/disease to a replacement herd id; a swap cannot clear a hold | `source-verified` |
| Guard failure safety | `buyLivestockFromSales` checks cap, facility, ledger and cash before any mutation; `livestockSaleGate` runs before head removal in every outlet except rehome | `source-verified` |
| Retry idempotence | `pen-remediation`, `herd-incident-clean`, evasion fine, missed pickup write-off, and booking deposits are once-keyed | `source-verified` |
| Economic viability (source-derived, not probed) | feedlot purchases 380 kg at 120,000 c/head + 3-day starter feed (10 kg/head/day × 30 c/kg = 900 c); grows to 650 kg over 180 d at 1.5 kg/day ceiling; `graded-carcass` priced from catalog base per lb × 0.62 dressing | `source-verified` |

## Caveat

- Pen condition / ammonia / hygiene decay is opt-in through `manage_predation`: a second
  feedlot batch that never opts in gets clean `penConditionBand`, ammonia 0 and gain factor
  1.0 regardless of `manureKg` (F-03).
- `beef_feedlot` is not an accepted input alias; automation replaying the audit prompt must
  use `feedlot`.
- The Night manure labour debit (`MANURE_HANDLING_CENTS_PER_HEAD_DAY = 1`) is charged only
  when cash is sufficient; an insolvent farm skips it rather than accruing a payable, so the
  recurring support cost is not a liability.
