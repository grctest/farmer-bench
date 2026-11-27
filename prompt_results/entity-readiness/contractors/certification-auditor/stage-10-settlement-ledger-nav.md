# Stage 10 — Settlement, ledger and NAV

**Question.** Do per-acre costs and certified premiums post once through `postLedgerEntry`, do cash and NAV reflect them at the same tick, does `scoreFarmRun` count certification status and associated assets/liabilities, and does state survive `runTick` and the year boundary?

**Stage verdict.** **Partially functional.** Fees post once as balanced entries; premiums settle into cash through the sale path; certification state is invariant-checked and persists. `scoreFarmRun` does **not** read certification status or a certification asset/liability bucket — the only scoring effect is indirect through cash. All claims **source-verified**.

## Evidence matrix

| Claim | Evidence | Class | Gate |
|---|---|---|---|
| Enrollment/reinstatement fee posts once | `registry/certification.ts:110-125`, `compliance.ts:989-1005`; `postLedgerEntry:132` validates balance and rejects closed ledger | source-verified | Settled ✓ |
| Cash updated at the same tick | `finance.cashCents = accountBalanceCents(ledger,'cash')` at `registry/certification.ts:137-140`, `compliance.ts:1016-1019` | source-verified | Settled ✓ |
| Premium settles into sale cash | sale price multiplier then `sellSpotLot` (`market-channels.ts:688-699`); no separate receivable | source-verified | Settled ✓ |
| Ledger invariant ties cash to finance | `assertStateInvariants` hub (`invariants.ts:89-142`) checks ledger cash vs `finance.cashCents` | source-verified | Settled ✓ |
| `scoreFarmRun` ignores certification status | `scoring.ts#scoreFarmRun:813`, `#computeNav:635`, `#computeDetailedNav` / `#environmentalQualityBreakdown` have no certification reference (grep of `certif` in `scoring.ts` = 0) | source-verified | Settled ✗ (CA-10) |
| State survives tick and year boundary | `runTick:80-105` advances clock (year rollover `clock.ts:122-130`) and re-runs `assertStateInvariants`; `assertCertifications:672-704` | source-verified | Durable ✓ |
| Multi-year transition memory persists | `startedAt` and `certifiedAt` are stored (`compliance-state.ts:14-16`); `certificationStatus:83-88` derives from stored `startedAt` across `yearIndex` | source-verified | Durable ✓ |
| No certification NAV bucket | scoring NAV buckets documented in `lat.md/scoring.md:17-19`; none names certification | committed-artifact + source-verified | Settled ✗ |

## Full trace

- **Public tool/action + exact schema.** `apply_certification`, `reinstate_certification`, and the three sale tools; no tool posts certification fees directly other than the two handlers above.
- **Registration / availability predicate.** As stages 1 and 5.
- **Handler.** Fee postings at `registry/certification.ts:110-142` and `compliance.ts:989-1021`.
- **Engine mutation.** Ledger append + cash sync + certifications append/status flip.
- **Scheduler / Night caller.** Night audit has no ledger posting; the later inspection lottery posts the fraud fine if caught (`finance/compliance-night.ts:68-86`).
- **Persisted state + invariants.** `assertStateInvariants` called by `runTick:102-104` and by persistence reads (`snapshot-storage.ts:344`); `assertLedgerBalanced` (`ledger.ts:214`) is part of the invariant set.
- **Observation / alert.** `get_upcoming_obligations` projects certification expiry (`tools/registry/finance.ts:133-142`); observation deadlines as stage 8.
- **Ledger / NAV settlement.** Chart of accounts uses `marketing` debit for fee and `cash` credit; premium appears inside sale revenue; `scoreFarmRun` reads cash/asset buckets but not certification state.
- **Exact source symbols.** `postLedgerEntry:132`, `accountBalanceCents:194`, `assertLedgerBalanced:214`, `scoreFarmRun:813`, `computeNav:635`, `runTick:80`, `assertStateInvariants:89`, `assertCertifications:672`, `advancePhase:100`.
- **Evidence class.** source-verified except the committed scoring doc note, which is committed-artifact; runtime not re-probed.

## Gaps and fixes

`CA-10` (no certification NAV bucket) in [findings-and-fixes.md](findings-and-fixes.md). Fee/premium post-once paths are preserved and need regression coverage, not repair.
