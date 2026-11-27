# Stage 9 — Settlement and ledger/NAV

**Frame:** seed `farmbench`, `standard`, 365 days. Source-only; no runtime probe.

## Evidence matrix
| Claim | Source | Class | Result |
|---|---|---|---|
| Debits `contractor_expense` at `ratePerAcre×acres`, cash once | prompt vs `machinery.ts:2948` and `coop-system.ts:1164` | source-verified | **Tiling debits `structures`**, not `contractor_expense` |
| Work-order completion does not charge twice | completion helper only mutates field | source-verified | Present |
| `scoreFarmRun` counts expense and durable field value | `scoring.ts:968-1010`; `navAssetTotalCents:1022-1042` (`structures`, `land`) | source-verified | Present |

## Trace
Immediate tiling posts with `accountId: tileInstalled ? 'structures' : 'contractor_expense'` (`machinery.ts:2948`); Night settlement uses the same choice (`coop-system.ts:1164`). The amount is `ratePerAcre*acres` = `95000 * field.acres` (`machinery.ts:2510,2374`), so a capital-asset account is debited consistently with an installation, but the prompt's `contractor_expense` claim is false (TD-04). `postLedgerEntry` enforces balance (`ledger.ts:141-199`), cash is recomputed (`machinery.ts:3003`; `coop-system.ts:1177`), and the tiling effect is not re-applied at a second charge. NAV prices `structures` and land, so the installation's value is reflected in scoring.

## Verdict
**Partially functional** — settlement is balanced and once-only; the account and rate differ from the prompt.
