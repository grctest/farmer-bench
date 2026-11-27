# Stage 4 — Embryo transfer

## Stage verdict

Partially functional. A paid seeded donor→recipient transfer mutates the recipient's breeding state and posts a balanced fee, but the canonical `donorId`/`recipientId` keys exposed by schema and alias table are not read by the handler, donor-side records are absent and same-day transfer IDs collide (source-verified; runtime not re-probed).

## Scope

Trace `transfer_embryo`: donor/recipient schema aliases, compatible owned herds, open recipient, cost, seeded success and records on both sides.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `transfer_embryo` at `src/farmbench/tools/registry/advanced-reproduction.ts#advancedReproductionToolEntries` (order 94.91, phase `M/A/E`); in `TOOL_REGISTRY` at `src/farmbench/tools/registry.ts:188`. | source-verified |
| Provider schema / fallback / aliases | Fallback admits `donorHerdId`, `donorId`, `donor_id`, `recipientHerdId`, `recipientId`, `recipient_id`; `TOOL_ARG_ALIASES` maps `donor_id`→`donorId`, `recipient_id`→`recipientId` (`src/farmbench/tools/registry-types.ts:248-249`). Handler reads only `donorHerdId`/`donor_id` and `recipientHerdId`/`recipient_id` (:57-62). | source-verified |
| Dispatcher validation | `validateToolArgs` accepts all admitted keys; `normalizeToolArgKeys` mirrors `donor_id`→`donorId` but does not delete the original, so `donor_id` still works while bare `donorId` does not. | source-verified |
| Handler | `registry/advanced-reproduction.ts:55-79` passes resolved ids plus context seed to `transferEmbryo`. | source-verified |
| Engine mutation | `src/farmbench/engine/advanced-reproduction.ts#transferEmbryo` (:272-354): distinct owned herds, `breedable()` compatibility, open recipient, cash ≥ `EMBRYO_TRANSFER_COST_CENTS` (250,000), seeded `uniform` on `breeding.conception`, recipient breeding set on success, `pay()` posts the fee. | source-verified |
| Scheduler / Night caller | Synchronous handler; gestation continues through `advanceHerdGestation` at Night (`src/farmbench/engine/livestock-tick.ts:535`). | source-verified |
| Persisted state / invariants | `EmbryoTransferRecord` appended only to `recipient.advancedReproduction.transfers`; `src/farmbench/engine/state/invariants-extra.ts:469-474` validates day/succeeded but not id uniqueness. | source-verified |
| Observation | `get_advanced_reproduction_status` projects recipient transfers only. | source-verified |
| Ledger / NAV / scoring | Veterinary debit/cash credit via `#pay`; `assertStateInvariants` cash/ledger agreement; future head gain via `livestockNavValueCents`. | source-verified |

## Positive path

With `donorHerdId` and `recipientHerdId` supplied on two compatible owned herds and 250,000 cents cash, one transfer records a seeded outcome, charges the fee and can set the recipient `bred`.

## Negative / guard path

Same donor/recipient → `VALIDATION_ERROR`; unknown herd → `UNKNOWN_HERD`; incompatible species → `WRONG_SPECIES`; non-open recipient → `BREEDING_NOT_READY`; low cash → `INSUFFICIENT_FUNDS`. Sending only canonical `donorId`/`recipientId` yields `UNKNOWN_HERD` (AR-01).

## Citations

`src/farmbench/tools/registry/advanced-reproduction.ts:46-81`; `src/farmbench/tools/registry-types.ts:206-267,274-315`; `src/farmbench/engine/advanced-reproduction.ts#transferEmbryo` (:272-354), `#EMBRYO_TRANSFER_SUCCESS` (:51); `src/farmbench/engine/state/invariants-extra.ts:469-474`.

## Stage findings

- **AR-01 — High:** handler ignores the canonical alias targets `donorId`/`recipientId` that its own schema and `TOOL_ARG_ALIASES` advertise.
- **AR-02 — Medium:** donor herd receives no `EmbryoTransferRecord`; the donor-side accounting promised by the prompt is absent.
- **AR-03 — Medium:** id `ET-${year}-${day}-${transfers.length+1}` is scoped per recipient, so two recipients on the same day both receive `ET-Y-D-1`; no invariant rejects the collision.
