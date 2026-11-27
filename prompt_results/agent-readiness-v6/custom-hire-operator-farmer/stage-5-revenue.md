# Stage 5 — Revenue

**Stage verdict:** Partially functional · **Technical:** Partially functional · **Economic:** Not verifiable (source-only; no persona season run).

**Evidence labels:** source-verified (current tree) · committed-artifact (repo docs/reference) · historical (prior audit, leads only). No runtime-probed claims.

**Audit frame:** seed: not probed (source-only) · rulesetId: standard (default per root README) · opening scenario id: not probed · horizon: 365 days.

## Scope

Published rate × units, owner-hour conflicts, phase/season caps, direct costs, late/failed liability and one balanced ledger/NAV posting for accept_custom_job and record_ancillary_income.

## Evidence chain

| Link | Current source | What it establishes | Label |
|---|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/market-channels.ts#accept_custom_job; src/farmbench/tools/registry/finance.ts#record_ancillary_income` | both entries M/A/E | source-verified |
| Provider schema / fallback / aliases | `src/farmbench/tools/input-schema-fallbacks.json#record_ancillary_income` | rateCents/units/offFarmHours/fuelCents/laborCents/wearCents admitted | source-verified |
| Dispatcher validation | `src/farmbench/runner/tool-validation.ts#validateToolArgs` | generated closed validation | source-verified |
| Handler | `src/farmbench/tools/registry/finance.ts#record_ancillary_income` | dominance guard, margin and caps applied | source-verified |
| Engine mutation | `src/farmbench/engine/custom-job-market.ts#acceptCustomJob` | published rate/units only; unconditional owner-hour check; per-offer idempotency | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/ancillary-income.ts#phaseAncillaryCapCents / #cappedAncillaryIncomeCents` | phase/season caps bound gross | source-verified |
| Persisted state / invariants | `src/farmbench/engine/custom-job-market.ts#customJobsFor` | accepted ids and settled records persisted once per offer | source-verified |
| Observation | `src/farmbench/engine/observe.ts#buildObservation` | postings and notices surfaced | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry` | custom_work credit and cash debit; liability via losses/cash | source-verified |

## Positive path

A conforming accepted job posts net cash to custom_work with one ledger memo; a second acceptance returns ALREADY_ACCEPTED with no second posting; caps and liability reduce cash.

## Negative / guard path

Oversized jobs are refused by CAPACITY_EXCEEDED before posting; caller-supplied rate/unit/client marks cannot create revenue because offers come from published state; the persisted/result revenue mismatch (V26-04) remains.

## Exact citations

- `src/farmbench/engine/ancillary-income.ts#phaseAncillaryCapCents`
- `src/farmbench/engine/ancillary-income.ts#cappedAncillaryIncomeCents`
- `src/farmbench/engine/custom-job-market.ts#customJobOwnerHours`
- `src/farmbench/tools/registry/finance.ts#record_ancillary_income`

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| V26-04 | Medium | gross/net revenue fields disagree. |
