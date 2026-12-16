# Findings and fixes — identity-preserved settlement

Verdict **READY-WITH-GAPS**: the premium is gated, capped and paid, but two pieces of gate evidence
are weaker than the docs imply.

## F1 [Medium] Isolation gate is caller-asserted

- **Where:** `src/farmbench/tools/registry/markets-specialty.ts#record_isolation` (persists
  `distanceM`), read back by `src/farmbench/tools/registry/markets-specialty.ts#deriveIdentityRecord`
  and consumed by `src/farmbench/engine/specialty-contracts.ts#specialtyIdentityGates` via
  `isolationDistanceMet`.
- **Why:** an agent can satisfy the 50 m isolation gate by typing `50`; no field geometry,
  neighbouring-crop distance or inspection evidence is consulted, and `neighbouringCrop` is optional.
- **Fix:** derive isolation from persisted field/neighbour geometry, or accept only an inspection
  record bound to a completed work order (mirroring `operations-log` verification), and keep
  absence failing closed.
- **Evidence:** source-verified.

## F2 [Low] `allMet` folds a string into a boolean AND

- **Where:** `src/farmbench/engine/specialty-contracts.ts#specialtyIdentityGates`
  (`allMet: Object.values(gates).every(Boolean)`).
- **Why:** `cleanoutEvidence` is `'met' | 'short' | 'no_evidence'`; the latter two are truthy, so
  the aggregate's truth depends on the parallel `cleanout` boolean staying in sync.
- **Fix:** compute `allMet` from an explicit boolean list
  (`approvedSku && isolation && cleanout && offType && refuge && audit`), keeping
  `cleanoutEvidence` as a diagnostic field.
- **Evidence:** source-verified.

## F3 [Low] Refusal payload gives one enabling tool for all gates

- **Where:** `src/farmbench/tools/registry/markets-specialty.ts#settle_specialty_contract`
  (`enablingTool: 'sample_lot'` on `IDENTITY_GATES_FAILED`).
- **Why:** isolation/cleanout/refuge/SKU failures are not remediated by sampling; the agent can loop
  on a tool that cannot change the outcome.
- **Fix:** map each failed gate to its writer (`record_isolation`, `manage_sprayer clean`,
  `order_input`, `sample_lot`) in the refusal data.
- **Evidence:** source-verified.

## F4 [Medium] No read-only gate preview in observation

- **Where:** `src/farmbench/engine/observe.ts#buildObservation` /
  `src/farmbench/engine/observe-views.ts` specialty slice.
- **Why:** the only way to see gate results is `sample_lot`, which persists a sample; there is no
  read-only projection, so orientation mutates state.
- **Fix:** publish a non-persisting gate projection (lot, programme, failed gates, missing documents).
- **Evidence:** source-verified.

## Verified working

- **source-verified** `identityPreservedSettlementCents` is called by `settle_specialty_contract` and
  its `passedSpec` is `gates.allMet`.
- **source-verified** The premium is capped at `MAX_IP_PREMIUM_CENTS_PER_BU` (500) and at least one
  programme (800 c/bu) exceeds the cap.
- **source-verified** A failed gate rejects with zero settlement and no inventory consumption; the
  canola feed diversion is the one discounted outlet.
- **source-verified** Cash posts as a balanced `cash`/`crop_sales` entry, and caller
  `priceCentsPerUnit`, `passedSpec`, `ipPremiumCentsPerBu` marks are echoed as ignored.
- **source-verified** All seven specialty tools are registered in `src/farmbench/tools/registry.ts`.
