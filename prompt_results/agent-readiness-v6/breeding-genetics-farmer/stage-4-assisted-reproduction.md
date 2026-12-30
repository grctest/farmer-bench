# Stage 4 — Assisted reproduction

`schedule_sync_protocol`, `transfer_embryo`, and
`manage_livestock action=breed method=ai`; protocol IDs, breedable/open-herd
prerequisites, costs, donor/recipient compatibility, seeded success, pending AI
resolution, and duplicate protocol/transfer records.

## Verdict

**Partially functional** (source-verified; not runtime-probed).

- All three tools exist, are livestock-only and registered once. Costs post to
  `veterinary`/`cash`; success is seeded on `breeding.conception`; timed AI
  resolves on Night via `advanceReproductionNight` (called from
  `labor-system.ts#runNightDomainPasses`).
- **Defects:** advertised `cosynch` is not an accepted id (`co_synch`)
  (F-BG-04); ET is capped at 8 lifetime transfers with no archival (F-BG-06);
  the ET donor stamp is cleared on Night birth without being applied to the calf
  (F-BG-02); timed-AI resolution does not charge a straw/semen fee (noted
  below).

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed — tools registered once | Pass | `advanced-reproduction.ts#advancedReproductionToolEntries`: `schedule_sync_protocol` (94.9), `transfer_embryo` (94.91), `get_advanced_reproduction_status` (94.92); included once in `registry.ts:212` | source-verified |
| Exposed — protocol id contract | **Fail** | `SYNC_PROTOCOLS` keys are `ovsynch`, `presynch`, `co_synch`; docs/description say `cosynch`; `isSyncProtocolId` uses `Object.hasOwn`, so `cosynch` → `UNKNOWN_PRODUCT`; status read does not publish the catalogue | source-verified |
| Reachable — breedable/open/age/condition | Pass | `scheduleSyncProtocol` checks `breedable`, `isBreedingReady` (`breedingReady`), no unfinished protocol; `transferEmbryo` checks distinct herds, species match, recipient open, `isBreedingReady` | source-verified |
| Reachable — cost & cash | Pass | `scheduleSyncProtocol` checks cash ≥ protocol `costCents`; `transferEmbryo` checks cash ≥ 250,000; `breed method=ai` checks `SEMEN_FEES_CENTS` | source-verified |
| Executed — seeded success / pending AI | Pass | `advanceReproductionNight` calculates `syncProtocolConception` probability × protocol efficacy, rolls `breeding.conception`, marks protocol `completed`, sets `breeding.status='bred'` only if still open | source-verified |
| Effective — donor/recipient compatibility | Partial | species class equality enforced; donor not required to be open/pregnant-free; `donorGeneticsStamp` reads donor ledger EPDs and `resolveCalvingGenetics` inbreeding | source-verified |
| Effective — ET offspring inheritance | **Fail** | `transferEmbryo` stamps `embryoDonorGenetics`; `advanceHerdGestation` clears it at calving; Night detail birth (`livestock-detail-tick.ts`) never reads the stamp (F-BG-02) | source-verified |
| Effective — duplicate protocol/transfer records | Pass | one unfinished protocol refused; ET transfer id includes global sequence; second ET to a now-bred recipient refused `BREEDING_NOT_READY` | source-verified |
| Repeatable | **Fail (ET)** | `FOUNDATION_BOUNDS.maxEmbryoTransfers = 8` counted globally across herds; no pruning/archival (F-BG-06) | source-verified |
| Observable — alert / enabling tool | Pass | `advancedReproductionAlerts` → `observe-views.ts` → `buildObservation`; `enablingTool: 'get_advanced_reproduction_status'`; status tool returns `pending` | source-verified |
| Settled/durable | Pass | protocol/transfer costs balance on the ledger; protocol and transfer records persist on `herd.advancedReproduction` | source-verified |

## Complete trace

| Element | Detail |
|---|---|
| Public tools | `schedule_sync_protocol` (`protocolId`/`protocol_id`, `herdId`/`herd_id`); `transfer_embryo` (`donorHerdId`/`donor_id`, `recipientHerdId`/`recipient_id`); `get_advanced_reproduction_status` (`herdId`, `cursor`, `limit`) |
| Exact schema | generated fallback differs: both include `protocol_id`/`donor_herd_id`/`recipient_herd_id`, `herd_id`, `action`; `limit`/`cursor` on status only |
| Registration/availability | `advanced-reproduction` phase M/A/E, in `LIVESTOCK_ONLY_TOOLS` (`registry.ts`); status phase `*` |
| Handler | `advancedReproductionToolEntries` invokes `scheduleSyncProtocol`, `transferEmbryo`, `advancedReproductionAlerts` |
| Engine | `advanced-reproduction.ts#scheduleSyncProtocol`, `#advanceReproductionNight`, `#transferEmbryo`, `#advancedReproductionAlerts`, `#SYNC_PROTOCOLS`, `#EMBRYO_TRANSFER_COST_CENTS` (250000), `#EMBRYO_TRANSFER_SUCCESS` (0.5); `livestock-genetics.ts#syncProtocolConception`; `livestock-ration.ts#conceptionProbability` |
| Night caller | `labor-system.ts#runNightDomainPasses` calls `advanceReproductionNight(next, clock, seed)` (~564) |
| Persisted state | `herd.advancedReproduction.{protocols,transfers}`; `herd.breeding`; `herd.embryoDonorGenetics`; `scheduled` (`BREED-ET-...`, `forecastOnly:true`) |
| Invariants | `invariants-extra.ts` validates protocols/transfers bounds and `isSyncProtocolId`; `assertGenetics` for ledger |
| Observation/alert | `buildObservation` merges `advancedReproductionAlerts` (pending/overdue timed AI, high when overdue) |
| Ledger/NAV | `pay()` posts `veterinary` debit / `cash` credit and sets `finance.cashCents`; ET cost 250,000 c; sync 26,000/32,000/38,000 c; AI semen 1,500/3,500/6,000 c |
| Source symbols | `advancedReproductionToolEntries`, `scheduleSyncProtocol`, `advanceReproductionNight`, `transferEmbryo`, `advancedReproductionAlerts`, `SYNC_PROTOCOLS`, `syncProtocolConception`, `conceptionProbability` |

## Notes and gaps

- The only discoverable protocol name is `cosynch` (docs + description), which
  is rejected; the engine accepts `co_synch`. The status read does not return
  `SYNC_PROTOCOLS`, so there is no way to learn the accepted ids/costs/efficacy
  from a tool (F-BG-04).
- Timed AI resolved by `advanceReproductionNight` charges no semen/straw fee
  (`SEMEN_FEES_CENTS` is only spent via `manage_livestock action=breed method=ai`).
  The 26k–38k protocol fee may be intended to cover the AI service; the source
  does not document that coupling.
- `embryoDonorGenetics` is cleared on successful calving (F-BG-09 as previously
  described is fixed), but only the manual `parturition` path applies it to the
  offspring; the live Night path drops it (F-BG-02).
- ET transfer records are not length-checked by `invariants-extra.ts`; the
  global cap is enforced only in `transferEmbryo`.
- No runtime probe was run; see [verification.md](verification.md).
