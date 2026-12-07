# Stage 7 - Action

Can the agent refresh or apply a fresh reading through a real tool and settle it?

## Evidence matrix

| Check | Result | Source | Evidence class |
| --- | --- | --- | --- |
| Order mutates state and ledger | Pass | `orderImagery` (`imagery.ts:210-242`) | source-verified |
| Apply mutates real per-zone irrigation | Pass | `applyImageryPrescription` -> `setVariableIrrigation` (`imagery.ts:307-316`) |
| Apply charges a real fee | Pass | 45,000 cents to `labor`/`cash` (`imagery.ts:55,317-333`) |
| Apply requires zones | Pass | `NO_MANAGEMENT_ZONES` (`imagery.ts:292-303`) |
| Refresh after cap | Fails | `RECORD_CAP_EXCEEDED` when 12 orders retained (`imagery.ts:153-156`) |
| Pruning of expired orders | Absent | no prune path in `imagery.ts`; only append (`:238`) | source-verified |

## Trace

- Ordering is a genuine mutation: it appends an order and debits `professional_fees` against `cash`; `finance.cashCents` is recomputed from the ledger.
- Applying a prescription requires a fresh order and management zones, charges 45,000 cents, and writes per-zone variable-irrigation factors that feed real irrigation settlement.
- Defect (see F-09-01): the order list is capped at `MAX_IMAGERY_ORDERS = 12` and expired orders are never pruned. After twelve lifetime orders (about six months at the satellite revisit cadence) every refresh returns `RECORD_CAP_EXCEEDED`, while `imageryAlerts` keeps advising `order_imagery`. The refresh action dead-ends.
