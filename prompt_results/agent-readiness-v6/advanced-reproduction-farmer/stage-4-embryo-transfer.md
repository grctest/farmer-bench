# Stage 4 - Embryo transfer

Does `transfer_embryo` admit donor/recipient schema aliases, require compatible owned herds and an open recipient, charge a cost, roll a seeded success, and record on both sides?

Evidence class: **source-verified**. Runtime **not re-probed**.

## Trace

| Gate | Tool/action and schema | Handler | Engine | Seed/stream | Persisted | Ledger | Exact symbol | Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Exposed | `transfer_embryo` with `donorHerdId/donor_id/donorId`, `recipientHerdId/recipient_id/recipientId` | `advancedReproductionToolEntries` order 94.91 | inline | - | - | - | `src/farmbench/tools/registry/advanced-reproduction.ts#advancedReproductionToolEntries` | source-verified |
| Schema keys | provider schema canonicalizes to `donorHerdId`, `recipientHerdId` (plus common `donor_id`/`recipient_id`) | - | - | - | - | - | `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` (via `REPRODUCTION_HANDLER_ARG_KEYS`), `src/farmbench/tools/registry.ts#fallbackInputSchema`/`mutationToolArgKeys` | source-verified |
| Aliases | `donor_id -> donorId`, `recipient_id -> recipientId`, `donorId -> donorHerdId`, `recipientId -> recipientHerdId` | - | `normalizeToolArgKeys` mirrors, never deletes | - | - | - | `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES`, `#normalizeToolArgKeys` | source-verified |
| Distinct herds | - | `donorHerdId === recipientHerdId` -> `VALIDATION_ERROR` | - | - | - | - | `src/farmbench/engine/advanced-reproduction.ts#transferEmbryo` | source-verified |
| Owned/compatible | - | both herds must exist; `breedable(donor) === breedable(recipient) !== null`; feedlot rejected | - | - | - | - | same | source-verified |
| Recipient open | - | refuses when `recipient.breeding.status !== 'open'` | - | - | - | - | same | source-verified |
| Readiness | - | **no age/condition check** (unlike `scheduleSyncProtocol`) | - | - | - | - | same | source-verified |
| Cost | - | `EMBRYO_TRANSFER_COST_CENTS` = 250,000, `pay` posts veterinary/cash | - | - | - | balanced | `#EMBRYO_TRANSFER_COST_CENTS` | source-verified |
| Success | - | `uniform(seed,'breeding.conception', clock.day, rngPhaseCoordinate(year,'night','embryo_transfer', donor:recipient), 0) < EMBRYO_TRANSFER_SUCCESS` (0.5) | `breeding.conception` | - | - | same | `#EMBRYO_TRANSFER_SUCCESS` | source-verified |
| Records | - | recipient gets an `EmbryoTransferRecord` with donor genetics; on success `breeding=bred`, `embryoDonorGenetics` stamped; calf path consumes it (`src/farmbench/engine/livestock-cohorts.ts` line ~1415) | - | - | `herd.advancedReproduction.transfers`, `herd.breeding`, `herd.embryoDonorGenetics` | - | same, `src/farmbench/engine/state/herd-state.ts#EmbryoTransferRecord` | source-verified |
| Unique id | - | `ET-${yearIndex}-${day}-${recipientHerdId}-${globalTransfers+1}` | - | - | - | - | same | source-verified |
| Invariants | - | transfer day 1..365, boolean success; **no cap and no id-uniqueness check for transfers** | - | - | `src/farmbench/engine/state/invariants-extra.ts#assertExpansionState` | - | same | source-verified |

## Findings

- **F3 (Medium): the recipient is not checked for breeding readiness.** `transferEmbryo` only requires an open (or absent) breeding status; a day-old calf or an animal below `BREEDING_WINDOWS.minAgeDays`/condition can receive an embryo. Fix: reuse `isBreedingReady(recipient)` before charging.
- **F4 (Medium): transfers are unbounded and the donor side keeps no record.** There is no cap check in `transferEmbryo` and no transfer cap in `assertExpansionState` (`FOUNDATION_BOUNDS` has `maxSyncProtocols` only), so the per-herd `transfers` array grows without bound over a season; the paid flush is recorded only as a recipient-side row plus a donor genetics stamp. Fix: add `maxEmbryoTransfers` to `FOUNDATION_BOUNDS`, enforce it in `transferEmbryo`, validate it in `assertExpansionState`, and record the donor side (or document that the donor is read-only).
- **F5 (Low): prior AR-01 is no longer reproducible, but the donor argument survives narrowing by accident.** `protocolId`/`protocol_id`, `donorHerdId` and `recipientHerdId` are now present in `TOOL_ARG_KEYS_BY_NAME` and in the closed validation key set (`VALIDATION_ARG_KEYS`). `donorHerdId` is kept by `mutationToolArgKeys` only because the shared word "herd" appears in the description; a future description edit would silently drop it. Fix: give `transfer_embryo` a hand-written schema with explicit `donorHerdId`/`recipientHerdId` properties.
- **F6 (Low): the parturition forecast row is clamped to day 365 in the same year.** `dueDay: Math.min(365, clock.day + gestationDays)` with `dueYearIndex: clock.yearIndex` compresses any transfer after day ~82 (cow, 283 days) into a same-year day-365 due date. It is `forecastOnly` and the real birth uses `breeding.daysBred`, so the impact is observability only. Fix: roll the due date into the next year (`dueYearIndex + 1`, remainder day) instead of clamping.
- Prior AR-02 (aiDay clamped) is **not reproducible** at `scheduleSyncProtocol` (F7 in findings).
