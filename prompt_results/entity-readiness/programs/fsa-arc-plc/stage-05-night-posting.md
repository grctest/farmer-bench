# Stage 5 — Night posting and once-only settlement

Verifies `postFsaArcPlc` runs at Night and pays at most once per year.

| Claim | Evidence | Class |
|---|---|---|
| Night caller | `engine/finance/lending-night.ts#settlementSweepsNight:127` calls `postFsaArcPlc` | source-verified |
| Day gate | `programs.ts:1220` returns state unless `clock.day === FSA_PAYMENT_DAY (215)` | source-verified |
| Once-per-year | `FSA_PAID_PREFIX` key `fsa_paid:<year>:<crop>` checked/appended (`:1237-1238,1393`) | source-verified |
| Ledger posting | `cash` debit / `gov_payments` credit via `postLedgerEntry` (`:1357-1373`), cash recomputed (`:1377-1380`) | source-verified |
| Duplicate claim | second claim on same key skipped with no posting | source-verified |

**Trace:** `runTick` → finance night → `settlementSweepsNight` → `postFsaArcPlc` → notices + ledger → `computeNav`.
**Verdict:** PASS.
