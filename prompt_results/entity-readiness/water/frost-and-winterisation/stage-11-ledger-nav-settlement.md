# Stage 11 — Ledger, NAV and settlement

Verdict: **Fully functional** [source-verified]. Every water action posts integer litres/cents once through balanced ledger entries; a denied irrigation posts no cash; held rights contribute to NAV with expiry handling.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `irrigate_field`, `winterise_irrigation`, `manage_water_ops action:frost`, `buy_water_right`, `repair_burst_pipe`, `get_nav_breakdown`. |
| Reachable | Pass | Cash/right/system gates per stages 2/3/7. |
| Executed | Pass | `postLedgerEntry` with `onceKey` support (`ledger.ts:150-266`); `postOnceKeyedLedgerEntry` (`:283`). |
| Effective | Pass | `finance.cashCents` debited from `accountBalanceCents(ledger,'cash')`; rights' `usedMl` and `irrigationEvents` persist. |
| Observable/recoverable | Pass | Ledger postings have deterministic ids/memos; notices for clamps/waste/caller inputs. |
| Settled/durable | Pass | Balanced-entry assertion (`assertLedgerBalanced`), safe-integer guards, close watermark; invariants run on every tick (`tick.ts:109-118`). |
| Repeatable/economical | Pass (static) | Once-keys and stamps prevent double posting across repair retries. |

## Posting ledger (all source-verified)

| Action | Amount | Posting | Source |
|---|---|---|---|
| Frost arm (`manage_water_ops action:frost`) | 18,000¢ | `crop_protection` debit / `cash` credit | `water-operations.ts:441-447` via `pay` |
| Winterise booking (`winterise_irrigation`) | 6,000¢ | `utilities` debit / `cash` credit | `tools/registry-work-orders.ts:2526-2552` |
| Irrigation energy (`irrigate_field` completion) | `irrigationEnergyCostCents` (integer) | `utilities` debit / `cash` credit | `water-rights.ts:2073-2089` |
| Water-right purchase | catalog-derived | `land` debit / `cash` credit | `tools/registry/water.ts:462-479` |
| Well test | 25,000¢ | `professional_fees` debit / `cash` credit | `water.ts:553-584` |
| Burst repair (Night) | 65,000¢ | `repairs` debit / `cash` credit, once-key `settlement:burst-irrigation-repair:<field>:<year>` | `agronomy-charges.ts:62-81` |
| Burst repair (`repair_burst_pipe` tool) | 65,000¢ only if Night did not post | `repairs` debit / `cash` credit | `tools/registry/infrastructure.ts:705-738` |
| Pivot service | 6,000¢ | `water-operations.ts#servicePivot` via `pay` | `water-operations.ts:61, servicePivot` |

## Complete trace

- **Public tools/actions & schema**: see matrix; all are mutation tools in domains `water`, `field_work`, `operations`.
- **Handler → engine mutation**: each handler calls a single engine authority (`acquireWaterRight`, `applyIrrigateCompletion`, `settleAgronomyCharges`, `pay`) and replaces state only after the dispatcher guard chain (`dispatcher.ts:1361-1362` normalize/validate, `:725` `requireToolResultCode`).
- **Scheduler/Night caller**: `advanceWaterOpsNight` (frost resolution, no charge), `settleAgronomyCharges` (burst bill), `runTick` (`tick.ts:83-120`) → `assertSummaryInvariants` → `assertStateInvariants`.
- **Persisted state/invariants**: `state.ledger` balanced and safe-integer; `finance.cashCents` reconciled from ledger; `state.water.rights[].usedMl <= annualLimitMl` (`invariants-sensing-marketing-water.ts:370`); `burstCostPosted` marker.
- **Observation/alert**: `get_nav_breakdown` reconciles buckets; notices mirror postings; `get_water_status` publishes energy/cost readouts.
- **NAV settlement**: `scoring.ts#waterRightCapitalCents` (`:390-403`) adds `right.acres × 1,000¢` for unexpired rights, zero for expired; `FORCED_LIQUIDATION_HAIRCUTS` (`:1068`, `:1100`) apply to growing crops and rights; `scoreFarmRun` carries both holding and forced bases. No dedicated winterisation/burst NAV bucket — those are cash expenses, correctly posted once.
- **Exact symbols**: `ledger.ts#postLedgerEntry`, `#postOnceKeyedLedgerEntry`, `#hasLedgerOnceKey`; `agronomy-charges.ts#burstIrrigationRepairOnceKey`, `#settleAgronomyCharges`; `water-rights.ts#applyIrrigateCompletion`; `scoring.ts#waterRightCapitalCents`, `#WATER_RIGHT_RESIDUAL_CENTS_PER_ACRE`.
- **Evidence class**: source-verified.

## Notes

- A denied irrigation (`NO_WATER_RIGHT`, `PIPE_BURST_ACTIVE`, `WELL_CAPACITY_EXCEEDED`, etc.) returns the original state and posts no cash (`water-rights.ts:1745-1760`, `field-work-irrigation-gates.ts:76-78`).
- `repair_burst_pipe` after Night already posted the bill uses `accountBalanceCents(ledger,'cash')` unchanged (`infrastructure.ts:733-738`), so the second call clears the stamp without moving money.
- The right purchase's `land` debit is a book transfer; NAV values the right separately at the flat per-acre residual. This is a documented provisional valuation, not a mint path.
