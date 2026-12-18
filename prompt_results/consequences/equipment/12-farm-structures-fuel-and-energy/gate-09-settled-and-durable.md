# Gate 9 - Settled and durable

Repairs, cleanup, energy, product sales, receivables, liabilities, insurance
and NAV must post once and survive replay/year rollover.

| Trace field | Evidence |
|---|---|
| Public tool/action and schema | Repair/build/sell tools, incident response, refuel, energy settle/export, insurance claim, `retire_enterprise`; all replayable through the dispatcher. [source-verified] |
| Registration/availability predicate | Dispatcher computes an idempotency key from `callId` + content hash of tool/args/phase/round (`runner/dispatcher.ts#invokeTool`), so a reused call id with different arguments cannot replay a stale result. [source-verified] |
| Handler | As gates 7-8. [source-verified] |
| Engine mutation | Engine settlements use once keys: `fuel-tank-leak:<tank>:<year>:<day>` (`fuel-pricing.ts#fuelTankLeakOnceKey`), `settlement:incident-response:<incident>:<action>` and `settlement:incident-loss:<incident>:<deadline>`, `machine-fire-loss:<event>`, `machine-fire-cleanup:<event>`, `energy-settlement:<site>:<year>`, `biogas-settlement:<digester>:<year>`, `power-export-settlement:<year>:<seq>`, `decommission-book:`/`decommission-discharge:`. `postLedgerEntry` rejects unbalanced entries (debits must equal credits), and `assertStateInvariants` requires ledger cash to equal `finance.cashCents`. [source-verified] |
| Scheduler/Night caller | Leak/incident/energy settlements run once in their Night pass; once keys make re-entry a no-op. [source-verified] |
| Persisted state | Ledger postings are append-only; `hasLedgerOnceKey` survives replay; year-scoped keys let a new year settle again without re-paying the old year. [source-verified] |
| Observation/alert | Posted receipts and notices; `posted: false` on a replay. [source-verified] |
| Recovery action | n/a |
| Buyer/disposal gate | Lien guard and in-use gates before any sale posting. [source-verified] |
| Ledger/NAV settlement | `computeNav`/`scoreFarmRun` read the same state; energy decommission payables are in `outstandingObligationsCents` (`accounts_payable`), so NAV carries the liability until discharged. [source-verified] |
| Exact source symbol | `src/farmbench/engine/ledger.ts#postOnceKeyedLedgerEntry`; `fuel-pricing.ts#postFuelTankLeakCostOnce`; `diversified-enterprises.ts#retireDiversifiedEnterprise`. [source-verified] |
| Evidence class | source-verified |

**Verdict: PARTIAL.**

Balance, once-keying and year durability hold for the postings that have them.
The qualification is economic reconciliation, not double-posting: the tank-leak
posting is keyed once, but its priced litres (`tankLeakLossLitres`) are not the
litres the same Night removed (`fuelTankLeakLitres`), and
`settlement.restoredLitres` is never posted back to inventory, so the ledger and
the inventory asset describe different events (F-12-01). Residual hardening note:
`applyStorageExplosion` and the bale-combustion liability postings carry no
once-key; replay from a restored pre-state is deterministic and replaces the
state, but a within-day re-entry into the Night tail would post twice. The
scheduler runs Night once per day, so this is not reachable through the public
dispatcher.
