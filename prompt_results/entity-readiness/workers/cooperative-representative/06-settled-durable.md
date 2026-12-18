# Gate roll-up — Settled and durable (superseded index)

Refreshed from the prior packet. Authoritative detail: [06-equity-patronage-settlement.md](06-equity-patronage-settlement.md), [12-economics-invariants-repeatability.md](12-economics-invariants-repeatability.md), [13-event-durability.md](13-event-durability.md).

**Result: Source-supported; runtime not re-probed.** Cash, equity, receivables/payables and inventory post once through balanced `postLedgerEntry` calls with id-derived once keys, and `scoring.ts#defaultPricers.coopEquity` folds haircut-valued equity into NAV/`scoreFarmRun`. `assertCoopState` requires `coop.equityCents === coop_equity` ledger balance, `patronizedBushels ≤ deliveredBushels`, at most one patronage notice per year, and matched default/payable markers; the dispatcher commits only after invariants pass.

Every co-op field lives in persisted `FarmState` seams with no year-boundary reset; `coopCallDebtKey` is constant and legacy year-keyed debt is consolidated, so call history and default debt survive rollover (COOP-M5 resolved). Structural durability is established; survival of an actual next tick/phase/year was not re-run.

Evidence class: source-verified structural. No runtime claim.
