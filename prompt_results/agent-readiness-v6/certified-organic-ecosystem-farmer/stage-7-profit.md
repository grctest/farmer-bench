# Stage 7 - Profit

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime: **not re-probed**.

## Evidence matrix

| Gate | Result | Evidence | Class |
|------|--------|----------|-------|
| Exposed | Pass | all revenue/cost paths are public tools | source-verified |
| Reachable | Pass | certification, credits and programs are reachable as above | source-verified |
| Executed | Pass | each path mutates persisted state through a real handler | source-verified |
| Effective | Partial | organic 18% premium cannot be realised in 365 days (arithmetic) | source-verified |
| Observable/recoverable | Pass | NAV via `scoreFarmRun` includes credit value (`scoring.ts`; `ecosystemCreditsNavCents`) | source-verified |
| Settled/durable | Pass | fees, premiums, credits and clawbacks post once | source-verified |
| Repeatable/economical | Not established | no fixed-seed run executed; economic result unknown | - |

## Trace

- **Revenue:** certified crop premium (`resolveCertificationSale`), ecosystem credit settlement (`settle_ecosystem_credits` and Night auto-settle), FSA ARC/PLC payment (`postFsaArcPlc`), CRP rental (`crpRentalNight`), grants.
- **Costs:** certification fee (`certification.ts:193-209`), registry fee (`advanced-systems.ts:1660-1679`), record labour (priced missing-record path), fraud/clawback fines (`certifications.ts:592`, `programs.ts:1232-1249`).
- **Receivables/inventory/NAV:** FSA receivable haircut (`fsaReceivableValuation`, `programs.ts:432`), ecosystem NAV (`ecosystemCreditsNavCents`), inventory and cash from settlements.
- **Second cycle:** a second field-year requires new records and a new ecosystem record; the stacking guard prevents double-claiming the same field-year.
- **Source symbols:** `src/farmbench/engine/scoring.ts#scoreFarmRun`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/ecosystem-markets.ts#ecosystemNavCents`, `src/farmbench/engine/programs.ts#postFsaArcPlc`.
- **Evidence class:** source-verified.

## Economic result

Not established. The only in-season certification premium is `organic_transitional` at 9%; the 18% organic premium is unreachable (F09-01). Ecosystem credits and FSA/CRP payments are reachable but their magnitude depends on the opening state and market prices, which were not re-probed. The stage is **partially functional**: all flows exist, but the persona cannot rely on the flagship organic premium and no profitability claim is made.
