# Gate 9 — Settled and durable

**Gate verdict: PASS for the live postings; PARTIAL where the cleanup/fouling legs cannot settle.**

## Posting inventory (source-verified)

| Leg | Posting | Once guard | Durability |
|---|---|---|---|
| Bale storage cost | `storage`/cash (`costCentsPerKg`) | lot sequence id | journal + lot |
| Lab test fee | `crop_protection`/cash 4,500c | test record id | journal + test |
| Combustion loss | `losses` debit / `inventory` credit | Night draw per lot/day | journal + lot |
| Rot loss | inventory quantity only (no ledger) | Night pass | lot |
| Emergency feed | `inventory` debit / cash credit | notice id `FORAGE-EMERGENCY-FEED-<year>` | journal + lot |
| Repair | `repairs`/cash/inventory | `repairLedgerOnceKey` | journal |
| Fire/leak | `losses`/cash | per-event keys | journal |
| Forage sale | cash debit, inventory credit, gain/loss | lot removed | journal |
| Bale-block reversal | reverses `<orderId> costs` | reversal memo once | journal |
| Cleanup | **no posting path** | n/a | n/a |

## Duplicate-hook checks

- Forage lots have canonical ids (`canonicalForageLotId`) and a persisted sequence; a replay cannot mint a second row.
- The Night pass is a pure state function; replay reproduces rather than compounds.
- The emergency-feed notice id is once per crop year.
- The bale block requeues and reverses costs once (reversal memo guard).

## NAV reconciliation

Lot quantity/value falls with rot and combustion; the ledger posts the combustion loss to balance inventory. Emergency feed raises inventory and lowers cash. No double counting found.

## Evidence

Source-verified. Replay execution: **not re-probed**.
