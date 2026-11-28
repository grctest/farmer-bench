# Stage 8 — Evidence and settlement

Final verdict on the fixed-seed audit loop.

## Intent (docs)

`lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/error-model.md`: observable, settled, deterministic behavior.

## Evidence assembled

- **[source-verified]** live-caller chains: `lienSaleGuard` → 14 sales handlers; `checkLenderCovenants` → `lending-night.ts#covenantsNight:163` → `finance-system.ts:144` → Night tick; waiver → `ledger.ts#postLedgerEntry:141` → `finance.cashCents`.
- **[runtime-probed]** seed-1 helper probes: `lienSaleGuard` blocked/released results; `covenantRemedy(2)` fee 50,000¢ / step-up 1 / cure day 306; `covenantResults` emits `Infinity` for zero liabilities/NAV (serialized `null`).
- **[committed-artifact]** `d65e9624` closed the disclosure and filing-gated-enforcement gaps; `b22a8a34` expanded `buildObservation` (still no lender view).
- Not probed: full 365-day dispatcher run (no `bun`). No end-to-end transcript is claimed.

## Verdict

**The core guarantees hold**: pledged sales are blocked at the handler, and covenant breach debits cash via a balanced posting. **Six residual findings** remain (three of them Low), chiefly the false breach marker on a *blocked* sale and the missing cure/re-pricing mechanics. No finding depends on a runtime-only observation; every one cites a current source symbol or a recorded probe.
