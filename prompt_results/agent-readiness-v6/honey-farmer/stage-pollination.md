# Stage 4 — Pollination

Tools: `manage_bees offers/accept_contract/inspect_contracts`.

## Evidence matrix
| Gate | Result | Evidence |
|---|---|---|
| Exposed | PASS | `manageApiaryContracts` (`registry-apiary-contracts.ts:222`) |
| Reachable | PASS | Contract windows + colony reservation |
| Executed | PASS (source) | `pollinationFactor` (`engine/bees.ts:690`), `effectiveHives` (`:783`), `requiredHivesPerAcre` (`:650`) |
| Effective | PASS | `APIARY_BLOOM_CALENDAR` (`calibrated-livestock.ts:343`) drives bloom seam (`bees.ts:680`) |
| Observable | PASS | `inspect_contracts` returns `settlementKind` (HNY-05 resolved per notes) |
| Settled/durable | PASS | `assertApiaryContracts` (`invariants-livestock.ts:523`) |
| Repeatable/economical | PARTIAL | Contract revenue vs. hive reservation unproven |

## Trace
- Tool/schema: offers/accept_contract/inspect_contracts.
- Registration/availability: `apiaryToolEntries`.
- Handler: `manageApiaryContracts`.
- Engine mutation: contract records; reserved colonies.
- Scheduler/Night caller: contract window tick.
- Persisted state/invariants: `assertApiaryContracts`.
- Observation/alert: contract windows and delivery evidence.
- Ledger/NAV: booking fee / revenue settlement; missed-contract standing effects.
- Evidence class: source-verified.
