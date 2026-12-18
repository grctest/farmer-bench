# Stage 4 — Assisted reproduction (schedule_sync_protocol, transfer_embryo, timed AI)

**Stage verdict:** Partially functional. Both tools are exposed exactly once, correctly gated, and their engine mutations are real and seeded. Two defects remain: the embryo-donor stamp is never cleared (F-BG-09, High), and the sync-protocol cap counts completed records without pruning (BG-M1). Evidence: source-verified.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `advancedReproductionToolEntries` registers `schedule_sync_protocol` (order 94.9, domain livestock, phase `M/A/E`), `transfer_embryo` (94.91), `get_advanced_reproduction_status` (94.92, `*`, readOnly) — exactly once each; `TOOL_REGISTRY` spreads the group at `registry.ts:211`. **source-verified** |
| Exposed (schema) | Pass | Exported schemas carry `herd_id`, `protocol_id`, `donor_herd_id`, `recipient_herd_id` (commit artifact `docs/reference/tools/livestock-7.json`); fallback keys `REPRODUCTION_ID_ARG_KEYS` (`input-schema-fallbacks.ts#REPRODUCTION_HANDLER_ARG_KEYS` 244–257) plus generated table admit all handler aliases. **source-verified + committed-artifact** |
| Reachable | Pass | `schedule_sync_protocol`/`transfer_embryo` are in `LIVESTOCK_ONLY_TOOLS` (`registry.ts#availableToolsForState` 1041–1078), so they appear only with a livestock domain. `scheduleSyncProtocol` requires breedable species (cow/ewe), open, age ≥ window, condition ≥ 2.5, cash, no unfinished protocol (`advanced-reproduction.ts#scheduleSyncProtocol` 164–187); feedlot rejected with `FEEDLOT_NOT_BREEDABLE`. **source-verified** |
| Executed | Pass | Tool invokes engine `scheduleSyncProtocol`/`transferEmbryo` with context seed (`advanced-reproduction.ts` registry lines 27–84). Both post balanced vet/cash ledger entries and re-derive `finance.cashCents` (`#pay` 137–155). **source-verified** |
| Effective | Pass | Sync books a `SyncProtocolRecord` with computed `aiDay`/`aiYearIndex`; Night AI resolves it with `syncProtocolConception` (weather + efficacy) and sets `bred` only if still open (281–330). Embryo transfer stamps donor EPDs/inbreeding on the recipient and adds a `forecastOnly` parturition row (412–478). **source-verified** |
| Observable/recoverable | Pass | `advancedReproductionAlerts` emits actionable pending-AI alerts with `enablingTool: 'get_advanced_reproduction_status'` (BG-16 resolved). `get_advanced_reproduction_status` returns protocols/transfers/pending. **source-verified / historical** |
| Settled/durable | Fail (donor stamp) | `embryoDonorGenetics` is set on successful transfer (`advanced-reproduction.ts:444`), read at `livestock-cohorts.ts#writeHerdCalvingGenetics:1433`, and **never cleared** → F-BG-09. **source-verified** |
| Repeatable/economical | Partial | Protocol records never pruned; cap 8 (`FOUNDATION_BOUNDS.maxSyncProtocols`, `state/foundation-seams.ts:12`) is reached on `protocols.length`, so 8 completed protocols permanently block a 9th (BG-M1). Transfer records have no cap at all (BG-M3). |

## Complete trace

- **Public tool / action / schema:** `schedule_sync_protocol(herdId, protocolId)`; `transfer_embryo(donorHerdId, recipientHerdId)`; `get_advanced_reproduction_status` (read-only).
- **Registration / availability:** `advancedReproductionToolEntries`, `LIVESTOCK_ONLY_TOOLS` gate, `TOOL_BY_NAME` uniqueness assertion (`registry.ts#TOOL_BY_NAME` 908+). **source-verified**
- **Handler:** `tools/registry/advanced-reproduction.ts` invoke bodies (27–43, 55–85); engine `advanced-reproduction.ts#scheduleSyncProtocol`, `#advanceReproductionNight`, `#transferEmbryo`, `#advancedReproductionAlerts`.
- **Engine mutation:**
  - `SYNC_PROTOCOLS`: ovsynch 10 d/32,000 c/1.05; presynch 14 d/26,000/1.0; cosynch 7 d/38,000/1.1 (`advanced-reproduction.ts:52–71`). ID `SYNC-<herd>-Y<year>-<n+1>`.
  - Night AI: `syncProtocolConception` (`livestock-genetics.ts#syncProtocolConception` 877–915) uses `conceptionProbability` with `heatDetection:'synchronized'`, optional sire/SKU/tank; `advanceReproductionNight` passes no insemination by default, so SKU is `standard` and no sire is stamped. Success draw uses `rngPhaseCoordinate(yearIndex,'night','sync_ai',herdId)` on `breeding.conception` stream.
  - Embryo transfer: cost 250,000 c, success 0.5 (`EMBRYO_TRANSFER_COST_CENTS`, `#EMBRYO_TRANSFER_SUCCESS` 77–80); donor genetics from `donorGeneticsStamp` reading `state.genetics.records` + `resolveCalvingGenetics` (336–359) — never from caller. Recipient gets `breeding: bred`, `embryoDonorGenetics: stamp`, and a transfer record with `donorGenetics`.
- **Scheduler / Night caller:** `advanceReproductionNight` has a live Night caller (documented in `lat.md/livestock-systems.md#Advanced reproduction` and `lat.md/livestock.md#Detail levels`): it sets `bred` only when the herd is still open, so a natural service in the meantime is not overwritten. **source-verified (documented live caller; no runtime probe)**
- **Persisted state / invariants:** `herd.advancedReproduction.protocols|transfers`, `herd.breeding`, `herd.embryoDonorGenetics`, `state.scheduled` (forecastOnly). `state/invariants-extra.ts#assertAdvancedReproduction` (652–674) validates protocol fields and `protocols.length <= 8`; no cap on transfers. **source-verified**
- **Observation / alert:** `advancedReproductionAlerts` severity high when overdue; `enablingTool` fixed (BG-16). **source-verified / historical**
- **Ledger / NAV settlement:** protocol and transfer fees debited `veterinary`, credited `cash`, balanced; cash from ledger. No NAV asset for a pending protocol (expense only). **source-verified**
- **Evidence class:** source-verified; schemas also committed-artifact; BG-16 resolution historical.

## Notes

- BG-15 (resolved): `ledgerBreedingCandidates` is the ledger-sourced candidate authority; reproduction does not trust caller EPDs — `donorGeneticsStamp` reads the persisted ledger. **source-verified / historical**
- BG-17 (resolved): the public sale surface funnels through `livestockSaleGate` (stage 5). **historical**
- F-BG-09 is the matching-audit still-open High finding: because the stamp is never cleared, `writeHerdCalvingGenetics` applies donor EPDs, `damId = donor.herdId` and `inbreedingCoefficient = donor.inbreedingPct` to **every** subsequent calf of that recipient herd, not just the transferred embryo. **source-verified**
