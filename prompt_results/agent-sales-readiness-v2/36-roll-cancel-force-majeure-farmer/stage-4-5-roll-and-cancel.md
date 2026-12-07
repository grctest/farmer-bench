# Stages 4–5: Roll and cancel

## Stage 4 — Roll

| Field | Value |
|---|---|
| Tool | `roll_forward_contract` (`advanced-systems.ts:1042`) |
| Engine helper | `contractRollOutcome` (`marketing-contracts.ts:1480`) |
| Mutation | contract `priceCentsPerUnit`, `deliveryDay`, `deliveryYearIndex`, and `htaPriced` for HTA (`1146-1152`) |
| Fee posting | `marketing` debit / `cash` credit for `outcome.feeCents` (`1103-1129`) |
| Price source | engine spot (`1066`); new price never caller-supplied (`1047`) |
| Fee override | caller may supply a fee only inside the published band, else ignored (`1501-1516`) |
| Evidence class | source-verified |

Roll changes contract state and pays the published fee. The captured price spread (`priceDeltaCents`) is reported but not posted; it is realized later when the re-priced contract settles. That is consistent with a re-pricing roll, not a cash settlement.

## Stage 5 — Cancel

| Field | Value |
|---|---|
| Tool | `cancel_forward_contract` (`advanced-systems.ts:1341`) |
| Engine helper | `contractCancelOutcome` (`marketing-contracts.ts:1546`) |
| Buyback | `quantity * (spot + FORWARD_SHORTFALL_PENALTY_CENTS_PER_UNIT)` (`1584-1587`) |
| Fee | shortfall-cancellation band midpoint, override only inside band (`1563-1583`) |
| Posting | cash debit / marketing credit if net > 0, else marketing debit / cash credit (`1394-1434`) |
| Evidence class | source-verified |

The buyback price is engine-derived (spot), not caller-supplied, and the cancellation fee is part of the net. The net is `contractedCents - buybackCents - feeCents` (`1588-1594`). Because signing a plain forward prices at `spot * 1.045` (`marketing-contracts.ts:388-401`), an immediate cancel can be net positive when `0.045 * spot > 15 + fee/unit`, i.e. roughly `spot > 611` c/bu for a 1-unit contract. See F36-3.
