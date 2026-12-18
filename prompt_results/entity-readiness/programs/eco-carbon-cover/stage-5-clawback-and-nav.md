# Stage 5: Clawback and NAV

Verdict: **Partial** · Evidence class: **source-verified** · No runtime probe.

Question: does `ecosystemPermanenceClawback` debit a later reversal, and does credit value land in NAV once with a visible verification/contract deadline?

## Complete trace

- **Public tool / schema.** `cancel_ecosystem_enrollment` — `src/farmbench/tools/registry/programs.ts#programsToolEntries`, order 24.5, name `:1715`, domain `programs`, action `cancel_ecosystem_enrollment`, phase `'M/A/E'`. Generated closed schema (`input-schema-fallbacks.json`) admits `recordId`, `reversalPct`/`reversal_pct`, `action`. Reachable from opening state (no prerequisite).
- **Availability / guards.** `NOT_FOUND` for unknown id (`:1727-1729`), `ALREADY_SETTLED` if already cancelled (`:1730-1732`), `UNKNOWN_PROGRAM` (`:1733-1742`). `yearsHeld = ecosystemYearsHeld(record, clock)` (`ecosystem-markets.ts:998-1005`), `reversalPct` from caller clamped only to `[0,100]` (`programs.ts#clampEcosystemPercentage:469-472`).
- **Handler → engine clawback.** `cancelEcosystemEnrollmentRecord` (`ecosystem-markets.ts:769-788`) calls `ecosystemPermanenceClawback` (`:954-993`): if `record.status !== 'verified'` → zero; if `yearsHeld < record.permanenceYears` → `clawbackCents = 2 × paid`, `status: 'cancelled'`, `reason: 'permanence_breach'`; else a caller `reversalPct` (default 0) yields `round(paid × reversal/100)`, `reason: 'reversal'`. The handler posts a balanced `fines` debit with `cash` credit for the affordable part and `accounts_payable` credit for the remainder (`programs.ts:1764-1799`), recomputes cash, and applies a bounded processor-standing hit (1–25 points, `:1808-1816`). No once key on this posting; the `ALREADY_SETTLED` status guard makes repeat cancellation a no-op.
- **Permanence defect.** `ecosystemEnrollmentRecord:225` sets `permanenceYears: Math.min(program.permanence_years, contractYears)`. For `eco-carbon-cover` (`permanence_years: 10`) enrolled via the season tool (`contractYears: 1`), `permanenceYears = 1`; one year later `yearsHeld >= 1` and a caller can pass `reversalPct: 0`, so the 10-year obligation costs nothing (EC-03). `ecosystemPendingClawbackCents` (`:1008-1019`) projects the same collapsed liability.
- **NAV path.** `ecosystemNavCents` (`ecosystem-markets.ts:942-951`) returns `0` unless `status === 'verified' && !ecosystemCreditsSettled(record)`, then returns `ecosystemCreditPaymentCents(program, creditsIssued) - record.registryFeeCents`. `ecosystemCreditsNavCents` (`:747-766`) sums that over verified, unsettled, un-keyed records. `src/farmbench/engine/scoring.ts#defaultEcosystemCreditsCents` (`:279-300`) calls it with **no programs** via `defaultPricers.ecosystemCredits` (`:302-310`), so the catalog branch returns 0 and the fallback uses `settlementQuoteCents - registryFeeCents` (`:294-298`). `computeNav` uses `defaultPricers` by default (`:1032-1034`), as do all production callers (`facade.ts:400`, tool status reads, `state/nav.ts:35`). The registry fee was already debited at enrollment (`professional_fees`/`cash`), so NAV subtracts it a second time (EC-05). `FORCED_LIQUIDATION_HAIRCUTS` applies 0.5 to ecosystem credits (`scoring.ts:1070-1071`), halving the already-understated bucket.
- **Scheduler / Night.** Expiry of verified records and auto-settlement run in `financial-lifecycle.ts:246-296` and `compliance.ts:316-324`; clawback is caller-triggered only — no Night pass projects or posts a pending clawback. `ecosystemPendingClawbackCents` is a read-only projection used by `get_ecosystem_markets` (`advanced-systems.ts:327-330`).
- **Persisted state / invariants.** `record.status` flips to `cancelled` and `creditsIssued` is zeroed on a permanence/reversal clawback (`ecosystem-markets.ts:780-785`); ledger postings balanced; invariant bounds status/credits/years (`invariants-advanced-systems.ts:1038-1094`). `assertStateInvariants` runs on night close and snapshot reads (`lat.md/simulation#Farm state and invariants`).
- **Observation / deadline.** `src/farmbench/engine/observe-alerts.ts:1026-1042` publishes a `ecosystem_contract_end` deadline with `enablingTool: 'settle_ecosystem_credits'` for each record with `endsYearIndex/endsDay`, skipping `expired`/`cancelled`. For the season option this lands in year+1, outside the 60-day horizon and outside a 365-day run (EC-06). There is no separate "verify by" deadline; `get_ecosystem_markets` and the sales slice are the only status reads.
- **Ledger / NAV settlement.** Clawback posts `fines` and cash/payable once per cancellation; settled credits move from the NAV bucket to cash; unsettled credits are counted once per record (subject to EC-01 duplicate records).

## Evidence matrix

| Gate | What current source shows | Symbol | Evidence class |
|---|---|---|---|
| Exposed | One `cancel_ecosystem_enrollment` tool with `recordId`/`reversalPct`, phase `'M/A/E'` | `programs.ts:1712-1722` | source-verified |
| Reachable | Status, program and already-cancelled guards; no cash precondition (shortfall goes to payable) | `programs.ts:1727-1749` | source-verified |
| Executed | `cancelEcosystemEnrollmentRecord` → `ecosystemPermanenceClawback`; balanced `fines` posting + standing hit | `ecosystem-markets.ts:769-788`, `:954-993`; `programs.ts:1764-1816` | source-verified |
| Effective | 2× paid for permanence breach, declared % for reversal; record cancelled and credits zeroed | `ecosystem-markets.ts:963-992`, `:780-785` | source-verified |
| Observable | Clawback cents/reason/standing delta in result; `pendingClawbackCents` in read tool; contract-end deadline | `programs.ts:1821-1834`; `advanced-systems.ts:327-330`; `observe-alerts.ts:1026-1042` | source-verified |
| Settled / durable | Ledger balanced, cash derived from ledger, status guard blocks a second cancellation | `programs.ts:1770-1807`, `:1730-1732` | source-verified |
| Repeatable / economical | Permanence collapses to 1 year and caller reversal can be zero; NAV fee double subtraction | `ecosystem-markets.ts:225`, `:977-980`; `scoring.ts:294-298`, `:309` | source-verified (EC-03, EC-05) |

## Notes / residual findings

- **EC-03 (High):** the 10-year permanence obligation is reduced to 1 year by `Math.min`, and a caller-declared `reversalPct: 0` avoids the residual reversal clawback. No Night pass enforces the catalog permanence window.
- **EC-05 (Medium):** NAV subtracts the registry fee that cash already paid; both catalog and fallback pricers do so, so the read tool and score agree with each other but not with settlement cash.
- **EC-06 (Medium):** the only deadline is a contract end in year+1, invisible in a 365-day run; no verification deadline is published.
- No Critical: clawback postings are balanced and once-per-cancellation via status; no harness crash path was found in this stage's current source.

Findings: [EC-03, EC-05, EC-06](../findings-and-fixes.md).
