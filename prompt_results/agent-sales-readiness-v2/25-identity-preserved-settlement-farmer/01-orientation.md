# Stage 1 - Orientation

Question: does `buildObservation` show specialty contract terms, identity gates and sample status before sale?

## Evidence chain

- `src/farmbench/engine/observe-views.ts:1218-1233` projects `credentials.identityPreserved` from inventory lots carrying `programmeId` (or a `malting` grade): `{lotId, programmeId, premiumCentsPerBu, enablingTool: 'settle_specialty_contract'}`.
- Contract terms: `get_specialty_terms` (`src/farmbench/tools/registry/markets-specialty.ts:765-805`) returns `SPECIALTY_PROGRAMME_TERMS` (documents, approved SKUs, premium, obligations, traps) for one programme or all ids.
- Identity gates and sample status: only produced by `sample_lot` (`markets-specialty.ts:632-690`), which returns `identity`, `gates` and `failed` and persists them on the lot/field. Nothing in `buildObservation` projects gate state, `specialtyIdentity` or the last sample day.
- Contract records: `get_specialty_terms` does not list signed contracts; `sign_specialty_contract` returns the contract id and terms (`markets-specialty.ts:372-556`).

## What works

Before sale the agent can see which lots carry a programme, the published per-bu premium, and the full terms/traps for the programme, with the settlement tool named.

## What is broken or missing

- **No gate or sample status in the observation.** The agent must call `sample_lot` on a lot to learn which gate fails; a failed sample is persisted but only its response carries the failure list.
- No signed-contract list or filed-document status is exposed outside the sign/file responses; `get_specialty_terms` is programme-level only.
- `premiumCentsPerBu` in the observation is the raw programme value, not the capped or unit-adjusted value actually paid (`markets-specialty.ts:1363-1368`).

## Agent impact

The agent can identify an IP lot and read its programme terms, but cannot see readiness (gates, sample, documents) without probing tools.

## Fix

Project into `credentials.identityPreserved` per lot: `gates` (or `failedGates`), `sampledDay`, `contractId`, `documentsFiled/documentsRequired`, and the effective capped `premiumCentsPerBu` for the lot's unit.
