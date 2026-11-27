# Stage 6 — Hub assertion

## Question

Does `assertStateInvariants` check every quantity and money field on each commit?

## Evidence

- **Source-verified:** `assertNonNegative:1228-1360` enumerates land values, finance debt/loans/accruals, inventory `quantity`/`valueCents`, machinery values, structure values, livestock head/values, apiary population/value, obligations, ledger account totals, scheduled amounts, work-order acres (explicitly exempt from safe-integer at `:1330,1345`), and field acres. `assertFinance:1002+` and delegated validators add more field-level checks.
- **Source-verified gap:** `extendedSystems.postharvest.processedKg` is validated only by `Number.isFinite(kg) && kg >= 0` in `invariants-extra.ts:134-140`, so fractional kg passes. `assertStateInvariants` is not invoked on tool commits (`dispatcher.ts:1508/1560`).
- **Runtime-probed:** direct hub call on a `1000.5` inventory quantity threw `state contains a negative or unsafe quantity: inventory.L-001.quantity=1000.5`; the same invalid state survived a dispatcher tool commit and failed only at Night.

## Verdict

**Broad but not exhaustive, and not at tool commit.** Findings F1, F2, F3 in [findings-and-fixes.md](findings-and-fixes.md).
