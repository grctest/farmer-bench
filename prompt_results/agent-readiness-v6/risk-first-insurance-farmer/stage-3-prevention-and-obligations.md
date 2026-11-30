# Stage 3 — Prevention and obligations

Audit frame: `--seed 1` (recorded, not executed) · `standard` · default opening · 365 days. Evidence **source-verified** unless labelled; runtime not re-probed.

Stage verdict: **Fully functional by source**.

## Scope

`get_upkeep`, `complete_upkeep`, `defer_upkeep`, `pay_payroll`, `file_tax_return`, `file_labour_compliance`, `buy_ppe`, lender/security tools; preventive spending/filings must change realized risk or penalties, not just record intent.

## Evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | Upkeep/payroll/tax/compliance/PPE/lender tools registered once. | `src/farmbench/tools/registry/finance.ts#financeToolEntries`; `compliance.ts`; `labor.ts` | source-verified | Pass |
| Reachable | Cash and deadline gates; upkeep deferral tracked. | `src/farmbench/engine/finance-upkeep.ts`; `engine/labor-system.ts` | source-verified | Pass |
| Executed | Handlers post costs and update upkeep/compliance state through dispatcher. | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `runner/dispatcher.ts#invokeTool` | source-verified | Pass |
| Effective | Deferred upkeep raises failure candidates; compliance filings change penalty exposure. | `src/farmbench/engine/finance/obligations-night.ts`; `compliance-system.ts` | source-verified | Pass |
| Observable / recoverable | Payable wall shows wages/payroll and obligations with due days. | `obligations-night.ts#upcomingObligationItems:57-118` | source-verified | Pass |
| Settled / durable | Payroll/rent/tax postings balanced once; state survives ticks. | `src/farmbench/engine/finance/payroll-night.ts`; `tax-audit-night.ts` | source-verified | Pass |
| Repeatable / economical | Second filing cycle structurally available; penalty economics not probed. | README.md | committed-artifact | Not verifiable |

## Complete trace

- **Public tool / action and schema:** eight named tool families.
- **Registration / availability predicate:** cash, deadlines, filer standing.
- **Handler:** posts costs and records filings/upkeep status.
- **Engine mutation:** upkeep/compliance/labor state persisted.
- **Scheduler / Night caller:** payroll/rent/tax Night passes post obligations.
- **Persisted state / invariants:** records validated after mutation.
- **Observation / alert:** payable wall and enabling tools.
- **Ledger / NAV / settlement:** balanced postings; liabilities in NAV.

## Positive path

Complete upkeep and file compliance on time; assert reduced failure exposure and no penalties.

## Negative / guard path

Defer upkeep and miss payroll; assert typed rejection/overdue notices and penalty postings.

## Findings raised in this stage

None. See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence caveat

Source-only at `b170effb`; runtime **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/emergency-response.ts#MAX_UNMITIGATED_LOSSES`, `src/farmbench/engine/emergency-response.ts#REPLANT_SEED_UNITS`, `src/farmbench/engine/emergency-response.ts#REPLANT_YIELD_FACTOR`, `src/farmbench/engine/insurance-engine.ts#indemnityCentsFromPolicy`. Historical stage analysis above is retained; no runtime probe was run.
