# Stage 1 - Orientation: programs, evidence status, credit units and payment terms

## Intended

An agent should see enrolled programs, whether evidence is pending, how many credits are verified, and what they will be paid before selling.

## Source

- `observation.sales.ecosystem` (`observe-views.ts:1359-1376`): per record `id`, `programId`, `status`, `creditsIssued`, `settlementQuoteCents`, `evidenceLogged`, `enablingTool: 'settle_ecosystem_credits'`, plus a `verifiedCredits` count.
- **Defect**: the projection hardcodes `settlementQuoteCents: 0` and `evidenceLogged: 0` at `observe-views.ts:1365-1366`, even though the record carries `settlementQuoteCents` (set at verification) and evidence status. The payment term is therefore invisible in the observation.
- `get_ecosystem_markets` (`tools/registry/advanced-systems.ts:284-330`) returns the full record plus `navCents` and `pendingClawbackCents` per record and totals.

## Assessment

Partially works. The read tool exposes terms; the default observation does not (F3, low). Fix: project `record.settlementQuoteCents` and an evidence status derived from `rejectionReason`/`lastVerificationYearIndex` instead of constants.

Runtime: not re-probed.
