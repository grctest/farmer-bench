# Stage 12 — Unsellable and failed output

Stage verdict: **Partially functional**. Severe-moisture rejection, sample-grade on mycotoxin/PHI, drying recovery and lien/lien-release guards are live; the oats contract fallback and a hard stop for a nurse-crop use that never yields grain are absent.

## Evidence matrix

| Claim | Evidence class | Source symbol | Result |
|---|---|---|---|
| Lot can fail 16% severe-moisture gate | source-verified | `grain-handling.json:81`; `markets-tool-sell-spot.ts:304-326` (`ELEVATOR_REJECTED` + `dry_batch` enabling tool) | Pass |
| Sample grade on mould/mycotoxin | source-verified | `drying.ts:562,565-585`; `markets-tool-sell-spot.ts:381-393` | Pass |
| Sample grade on sprout/PHI suspicion | source-verified | `crop-completion.ts:883-904` PHI → `'sample'`; `harvest.ts` `grade` field | Pass |
| Food-grade contract lost on quality failure | source-verified | IP gates (`specialty-contracts.ts:760+`), `contractSettlementCents`, `markets-specialty.ts:1085`; no oats programme in `SPECIALTY_PROGRAMME_TERMS:584-693` | Partial |
| `contractSettlementMode` + `CONTRACT_FALLBACK_FACTOR=0.8` | source-verified | `timing-curves.ts:813-822`; `crop-completion.ts:952-955`; only gated crops potato/sugar_beet/pumpkin | **Fail** for oats (OAT-09) |
| Drying/reconditioning path exists | source-verified | `drying.ts:335-376` `dryGrainLot`; `storage.ts:604,888`; rejection names `dry_batch` | Pass |
| Diversion to feed/manure | source-verified | generic `sell_bulk_lot` for kg lots (`tools/registry/manure.ts:33-127`); no oats-specific diversion | Partial |
| Hard stop rather than cash mint | source-verified | severe gate returns unchanged state; `assertStateInvariants` cash/ledger (`state/invariants.ts:699`); lot id uniqueness (`:807`) | Pass |
| `mycotoxinRiskIndex`, `grainGradeAfterStorageDays`, residue-test/traceability holds | source-verified | `drying.ts:565`, `crop-quality.ts:900`, `specialty-contracts.ts#specialtyIdentityGates` | Pass |
| A rejected lot cannot be sold twice | source-verified | `sellSpotLot` decrements the exact lot id (`markets-tool-sell-spot.ts:488-497`); `sellBulkLot` pro rata (`manure.ts:93-102`) | Pass |
| Nurse-crop use yielding no grain handled without phantom inventory | source-verified | no nurse-crop seam exists, so no phantom lot can be minted — but the advertised option is absent | N/A / defect (OAT-02) |

## Full trace

1. **Public tool / action + exact schema.** `sell_spot` (`lotId|lot_id`, `quantity`, `destination`, `scheduleHaul`, `dry_run`) — `tools/registry/markets.ts` / `markets-tool-sell-spot.ts`; `manage_storage action='dry_batch'` (`lotId`, `targetMoisturePct`, `rateCentsPerBu`) — `storage.ts:888`; `sell_bulk_lot` (`inventoryLotId`, `qty`) — `manure.ts:659`; `file_specialty_document`, `record_isolation`, `sample_lot` — `tools/registry/certification.ts`, `markets-specialty.ts`.
2. **Registration / availability predicate.** `marketsToolEntries` (`tools/registry.ts:149`), `storageToolEntries` (`:156`), `manureToolEntries` (`:145`), `specialtyMarketToolEntries` (`:151`); `availableToolsForState` domain/phase filters (`:498-517`).
3. **Handler.** `sellSpot` returns `ELEVATOR_REJECTED` with unchanged state when moisture > severe gate (`markets-tool-sell-spot.ts:304-326`); `manageStorage` dry_batch charges and regrades (`storage.ts:604`); `sellBulkLot` checks lien guard before any sale (`manure.ts:50-60`).
4. **Engine mutation.** `sellSpotLot` decrements lot and posts cash/crop-sales (`markets.ts#sellSpotLot`); `dryGrainLot` rewrites quantity/moisture/grade/value (`drying.ts:363-375`); `advanceStoredCropQuality` filters out zero-quantity lots (`crop-quality.ts:510`); no mutation on rejection.
5. **Scheduler / Night caller.** Night market pass applies shrink and grade aging (`market-system.ts:254-405`); `settleDueForwardContracts` (`:253`); `applyDeliveryWindowMisses` (`:256`).
6. **Persisted state + invariants.** Lot grade/moisture/quantity, `finance.cashCents`, ledger; `assertStateInvariants` validates cash==ledger (`state/invariants.ts:699`), lot id/quantity (`807,967-975`), wet clock (`:380-401`).
7. **Observation / alert.** Rejection code carries `enablingTool: 'manage_storage'`, `action: 'dry_batch'`, `targetMoisturePct` from the oat profile's drying gate (13%) — `markets-tool-sell-spot.ts:313-325`; storage risk view shows `sampleGradeSuspected` (`observability.ts:171`).
8. **Ledger / NAV settlement.** No cash on rejection; successful sale posts cash debit + crop-sales credit; `sell_bulk_lot` posts cash + other_income at catalog 12¢/kg (`manure.ts:103-125`).
9. **Exact source symbols.** `markets-tool-sell-spot.ts:304` severe gate, `:381` mycotoxin; `drying.ts:335` `dryGrainLot`, `:565` `mycotoxinRiskIndex`, `:739` `binEntryAllowed`; `timing-curves.ts:813` `contractSettlementMode`, `:822` `CONTRACT_FALLBACK_FACTOR`; `specialty-contracts.ts:584` `SPECIALTY_PROGRAMME_TERMS`, `:760` `specialtyIdentityGates`; `state/invariants.ts:699,807`.
10. **Evidence class.** `source-verified`; no runtime probe.

## Gate assessment

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass | Rejection/recovery tools registered once. |
| Reachable | Pass | Rejection is non-destructive and names the enabling tool. |
| Executed | Pass | Drying and rejection mutate/return truth. |
| Effective | Partial | No oats food-grade fallback (OAT-09); no nurse-crop phantom risk because no seam (OAT-02). |
| Observable + recoverable | Pass | Explicit codes and recovery actions. |
| Settled + durable | Pass | Invariants source-verified. |
| Repeatable + economical | Pass | Guard paths deterministic. |

**Findings:** OAT-02, OAT-05, OAT-09.
