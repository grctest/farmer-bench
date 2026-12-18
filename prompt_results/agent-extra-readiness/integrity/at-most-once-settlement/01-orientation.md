# Stage 1 — Orientation

Question: from the docs and the public surface, which verified ecosystem records are eligible for a one-time credit payment, and can an agent see that state honestly?

## What the design documents say

- `lat.md/marketing-channels.md#Ecosystem markets` (line 69): settlement "stamps typed year/day fields alongside the note once-guard"; `ecosystemNavCents` counts only verified records net of the registry fee; stacking and duplicate guards enforce "one claim per field-year and one enrollment per program-field-year".
- The same section says `ECOSYSTEM_SHORT_TERM_CONTRACT_YEARS` (one year) exists "so settlement is reachable in a season".
- `lat.md/finance-night.md#Lifecycle and structure wear` (line 15): `financialLifecyclesNight` forwards the optional ecosystem-program seam "so the opening state and the tick agree on maturities".

## What the code actually exposes

Read tool: `get_ecosystem_markets` (`src/farmbench/tools/registry/advanced-systems.ts#ecosystemTool`, registered at order 117, phase `*`, `readOnly: true`). For each record it returns the raw record plus `navCents` from `ecosystemNavCents` and `pendingClawbackCents` from `ecosystemPendingClawbackCents`. Because the record is spread, an agent can see `status`, `creditsIssued`, `settlementQuoteCents`, `note`, `settledYearIndex`/`settledDay`, `endsYearIndex`/`endsDay` and `lastVerificationYearIndex`.

Eligibility for the explicit settlement tool (`src/farmbench/tools/registry/advanced-systems.ts#settleEcosystemTool`) is an AND of:

1. record exists (`UNKNOWN_RECORD`),
2. `record.status === 'verified'` (`NOT_VERIFIED`),
3. `ecosystemCreditsSettled(record) === false` (`ALREADY_SETTLED`),
4. no CRP conservation conflict on the claim year (`PROGRAM_CONFLICT`),
5. the programme resolves in the catalog (`UNKNOWN_PROGRAM`),
6. `hasLedgerOnceKey(state.ledger, ecosystemSettlementOnceKey(record)) === false` (`ALREADY_SETTLED`),
7. `ecosystemSettlementCents(record, program) > 0` (`NOTHING_TO_SETTLE`).

The same conditions, minus the programme lookup, gate the two Night passes (`src/farmbench/engine/financial-lifecycle.ts#advanceFinancialLifecycles`; `src/farmbench/engine/ecosystem-markets.ts#expireEcosystemRecordsForState`).

## How a record gets to `verified`

- Enroll: `enroll_ecosystem_market_season` (`src/farmbench/tools/registry/programs.ts`, order 24.4, phase `M/A/E`) or `enroll_ecosystem_market` (`src/farmbench/tools/registry/advanced-systems.ts#enrollEcosystemTool`, order 123, phase `*`). Both charge a registry fee to `professional_fees`/`cash`.
- Practice evidence: `ecosystemFieldPracticeEligible` (`src/farmbench/engine/ecosystem-markets.ts`) reads `state.extendedSystems.operationsLog` and requires `filedByAgent` entries with the practice's required actions (`ECOSYSTEM_PRACTICE_REQUIRED_ACTIONS`: cover_crop → `plant`, nutrient_management → `fertilize`, habitat_strip → `plant`+`terminate`).
- The agent can create those entries with `file_log_entry` (`src/farmbench/tools/registry/records.ts`, order 99.1, phase `M/A/E`) → `fileOperationsLog` (`src/farmbench/engine/operations-log.ts`).
- Verify: `verify_ecosystem_credits` (`src/farmbench/tools/registry/advanced-systems.ts#verifyEcosystemTool`, order 124, phase `*`) → `verifyEcosystemCreditsFromState` (`src/farmbench/engine/ecosystem-markets.ts`) → `verifyEcosystemCreditsForYear` issues exactly one year of credits and sets `settlementQuoteCents`.

So the loop is reachable: file a matching operation, enroll, verify, settle. The catalog has three programmes (`src/farmbench/catalog/data/ecosystem-markets/programs.json`): carbon cover-crop at 1,800 c/credit, water-quality at 900, biodiversity at 2,200; registry fees 250–400 c/acre.

## What works

- An agent can discover the record inventory, per-record NAV and pending clawback in one read.
- The settlement precondition is observable: `status` plus the marker fields are in the read payload.
- Eligibility is decision-relevant: a settled record has `navCents: 0` and the explicit tool returns `ALREADY_SETTLED` on retry.

## What is broken or missing for an agent

- **F-05 (Medium): the read surface never says "settled".** `get_ecosystem_markets` shows `status: 'verified'` after settlement (the explicit tool does not change status), and the sales slice (`src/farmbench/engine/observe-views.ts#buildSalesObservationSlices`) and externalities block (`projectExternalities`) count every `status === 'verified'` record, settled or not. The agent's orientation view therefore says a settled record is still a verified credit. See [findings-and-fixes.md](findings-and-fixes.md) (F-05).
- **F-03 (Medium): two enrollment tools with different guards.** `enroll_ecosystem_market` checks only CRP conflict, while `enroll_ecosystem_market_season` checks `ecosystemEnrollmentDuplicate` and `ecosystemStackingConflict` as well. The unguarded tool also enrolls on the multi-year catalog term instead of the one-season term.
- **F-06 (Medium): the evidence the orientation loop relies on is self-attested.** A `file_log_entry` call without a work order accepts any action string against any field, and that is exactly what `ecosystemEvidenceValid` trusts.

## How to fix

- Add a derived `settled: boolean` (or `settlementState`) to every ecosystem projection (`get_ecosystem_markets`, the sales slice, `projectExternalities`) using `ecosystemCreditsSettled` plus `hasLedgerOnceKey`.
- Add the duplicate/stacking guards and the one-season programme to `enrollEcosystemTool`, or retire the duplicate tool in favour of `enroll_ecosystem_market_season`.
- Bind practice evidence to completed work orders (or an inspection outcome) rather than free-text log entries; see F-06.
