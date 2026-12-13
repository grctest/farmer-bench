# Gate 9 — Settled and durable

**Gate verdict: PASS for the live postings; PARTIAL for the unreachable cleanup and dryer-service legs.**

## Posting inventory (source-verified)

| Leg | Posting | Once guard | Durability |
|---|---|---|---|
| Night storage shrink | realized `storage` loss against inventory (`postMarketRealizedLoss`) | one Night pass per day | journal |
| Night heating loss | realized `heating` loss against inventory | one Night pass | journal |
| Drying fee | `storage`/cash | `dryerBatchFeeOnceKey(batchId)` | journal |
| Drying fuel | fuel expense / cash or inventory | `dryerBatchOnceKey(batchId)` | journal |
| Dryer refuel | fuel expense / cash | per call | journal |
| Bin prep | `repairs`/cash (2,500c) | year stamp | journal |
| Pest bait | `repairs`/cash (4,000c) | fresh-day stamp | journal |
| Co-storage isolation | storage/cash (500c) | once key | journal |
| Explosion lot loss | `losses` debit / `inventory` credit | per Night event (deterministic draw) | journal + lot stamps |
| Explosion liability | `losses` debit / `accounts_payable` credit | per event | journal |
| Cleanup | **no posting path** | n/a | n/a |
| Dryer service | **no posting path** | n/a | n/a |

## Duplicate-hook checks

- Drying batches have deterministic ids and once-keys; a replay returns `replayed` without a second fee or fuel post.
- Night decay runs once per phase tick and is a pure function of the state; replay from a snapshot reproduces, not compounds.
- Explosion draws on the `events` stream with a structure-specific coordinate.

## NAV reconciliation

Lots are carried at reduced quantity/value; the realized-loss postings keep the ledger balanced; structures and assets are carried at condition-derived value; the explosion payable reduces NAV through obligations.

## Evidence

Source-verified. Replay execution: **not re-probed**.
