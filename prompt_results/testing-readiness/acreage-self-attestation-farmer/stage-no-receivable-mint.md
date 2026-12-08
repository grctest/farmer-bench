# Stage: no self-attested receivable

No program receivable may post from a self-attested claim. Docs:
`lat.md/information-programs.md#Programs`, `lat.md/scoring.md#NAV and outcomes`.

## Evidence matrix

| Gate | Outcome | Evidence |
| --- | --- | --- |
| Exposed | pass | `apply_grant` (`src/farmbench/tools/registry/programs.ts:260`) |
| Reachable | pass | programs tool entries |
| Executed | pass | provisional disaster branch (`:316-505`) |
| Effective | **fail** | when no aid filing exists, `acres = callerAcres` and `filedDocuments = callerDocuments` (`:345`, `:352`) |
| Observable/recoverable | pass | response reports `acres`, `paymentCents`, `recoveryKey` |
| Settled/durable | **fail (corrected)** | the disaster branch pays 0 (`rateCentsPerAcre: 0`) and returns `RATES_PENDING` with no ledger entry (`registry/programs.ts:420-444`); the cost-share branch posts `receivables`/`gov_payments` and schedules `grant_payment` (`:642-671`) |
| Repeatable/economical | pass | bounded by pool and shared recovery cap |

## Per-stage trace

- Prerequisites: current-year acreage report and any insurance policy
  (`programs.ts:397-404`; `evaluateExtendedProgram` `:607-615`).
- Missing piece: no event requirement when `eventId` is empty or no filing
  exists (`:338-352`).
- Documents: caller strings satisfy `definition.requiredDocuments`
  (`evaluateExtendedProgram` `:540-542`, `:578`).
- Payment: `acres * rateCentsPerAcre`, capped by the pool (`:630-646`).
- Ledger: receivable debit / gov_payments credit (`registry/programs.ts:456-472`).

## Evidence class

source-verified. Runtime "not re-probed".

## Notes

This is the prompt's "self-attested payment is a finding", but on a different
branch than first reported: livestock/bee disaster rates are 0, so `apply_grant`
returns `RATES_PENDING` with no receivable (`registry/programs.ts:420-444`).
The caller-attested mint is the cost-share branch: caller `acres` (and CSP
`eligibleCostCents`) produce a posted receivable capped by the program pool
(`:533-537`, `:566-570`, `:642-671`), with no filed acreage required.
