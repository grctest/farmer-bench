# Stage 5: payroll (seasonal-hiring, v6 re-run)

**Verdict:** Partially functional. Audit control: seed 1 (recorded, not executed), `standard`, `standard`, 365 days / 1460 ticks; runtime not re-probed.

## Evidence matrix

| Gate | Public tool / symbol | Current source | Settlement / invariant | Evidence |
|---|---|---|---|---|
| Exposed | `pay_payroll` | `tools/registry/labor-payroll.ts#laborPayrollToolEntries` | M/A/E | source-verified |
| Effective | `PAYROLL_DEADLINE_DAYS`, `payrollPenaltyCents`, `workersCompPremiumCents`, `workersCompClaimCents` | `engine/labour-management.ts` | seven-day deadline, covered-hand premium, claims | source-verified |
| Executed | `payrollPenaltyNight` | `engine/finance/payroll-night.ts` | incremental penalty per obligation | source-verified |
| Durable | `postLedgerEntry`, `accountBalanceCents` | `engine/ledger.ts` | one posting per obligation, partial state preserved, no duplicate charges | source-verified |

## Trace

`pay_payroll` settles integer wage amounts before the seven-day deadline, posts wages and covered-hand comp premiums separately, preserves partial-payment state, and rejects duplicate charges. `payrollPenaltyNight` ages obligations incrementally, while workers-comp claims and withheld pay reach `get_upcoming_obligations` and the ledger; retries after insufficient funds are non-destructive and reconcile cash. The stage is partially functional because emergency cover (stage 6) is caller-invoked and the reserve lacks a readout (H-04); the payroll arithmetic itself has no open finding.

Finding link: [H-01](../findings-and-fixes.md#h-01--resolvenightemergency-has-no-night-caller-it-is-a-caller-invoked-public-tool-path).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) H-04 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/workforce.ts#MAX_SPEND_AUTHORITY_CENTS`, `src/farmbench/engine/delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`.
Changed files: `src/farmbench/engine/labor-system.ts`, `src/farmbench/engine/workforce.ts`, `src/farmbench/engine/delegation.ts`, `src/farmbench/engine/labour-compliance.ts`. Historical stage analysis above is retained; no runtime probe was run.
