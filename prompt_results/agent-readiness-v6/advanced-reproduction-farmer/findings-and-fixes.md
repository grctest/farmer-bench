# Findings and fixes — advanced reproduction (prompt 70)

Ranked per §6. Every item: exact file/symbol fix + proposed positive and
negative regression. Claims are **source-verified**; no regression was run
(runtime not re-probed).

## AR-02 (High) — "next Night" copy is false; embryo forecast clamps to day 365
- Evidence: `tools/registry/advanced-reproduction.ts:26` description vs
  `engine/advanced-reproduction.ts#SYNC_PROTOCOLS` (7/10/14d);
  `transferEmbryo` l.426 `Math.min(365, clock.day + gestationDays)`.
  The sync `aiDay` rollover (l.189-196) is correct — prompt note's sync clamp
  is **resolved**; this finding is the residual copy + forecast clamp.
- Fix: description → "Timed AI resolves at Night on the protocol AI date
  (7–14 days)"; forecast `dueDay/dueYearIndex` computed with the same
  ordinal rollover as `scheduleSyncProtocol` (l.186-196), never clamped.
- **+ regression:** book `co_synch` on day 360 → status/next-Night machine
  shows AI due day 367 = year+1 day 2, resolution after 7 nights, not night 1.
- **− regression:** embryo transfer day 300 → forecast due ordinal = day 583
  (year+1 day 218), `forecastOnly:true`; assert no day-365 clamp and no birth
  from the forecast row.

## AR-01 (Medium; downgraded from prompt High) — alias keys missing from provider schema
- Evidence: canonical `protocolId/donorHerdId/recipientHerdId` now admitted via
  `REPRODUCTION_ID_ARG_KEYS` (`tools/input-schema-fallbacks.ts:253`) +
  `TOOL_ARG_KEYS_BY_NAME` merge; but `donorId`, `recipientId`, `donor_id`
  absent (only `recipient_id`). `normalizeToolArgKeys`
  (`tools/registry-types.ts:358`) checks the **original** record per alias, so
  `donor_id→donorId` does not chain to `donorHerdId` in one pass.
- Fix: add `donor_id, donorId, recipientId` to `REPRODUCTION_ID_ARG_KEYS`;
  add `REQUIRED_TOOL_ARGS` entries for `schedule_sync_protocol`
  (`herdId|herd_id`, `protocolId|protocol_id`) and `transfer_embryo`
  (donor/recipient groups) in `tools/registry.ts` so empty calls fail as
  `VALIDATION_ERROR` with named paths instead of `UNKNOWN_PRODUCT`.
- **+ regression:** provider-schema call with `{donorId, recipientId}` and
  `{donor_id, recipient_id}` both reach `transferEmbryo` OK; empty
  `schedule_sync_protocol` → `VALIDATION_ERROR` listing `/herdId`, `/protocolId`.
- **− regression:** call with only `donorHerdId` (missing recipient) →
  `VALIDATION_ERROR`; bogus `protocolId:'xyz'` still `UNKNOWN_PRODUCT` with
  the offending id echoed.

## AR-03 (Medium) — donor eligibility and donor-side record missing
- Evidence: `transferEmbryo` checks recipient open (l.355) and species match
  (l.349) but never donor age/condition/open/bred (`isBreedingReady` l.93 is
  unused here); record+stamp written only to recipient (l.398-418).
- Fix: gate donor with `isBreedingReady(donor)` → `BREEDING_NOT_READY`;
  append a mirrored transfer record (or donor outcome entry) to the donor's
  `advancedReproduction.transfers`; surface both herds in
  `get_advanced_reproduction_status`.
- **+ regression:** ready open cow donor → transfer records on both herds.
- **− regression:** bred/immature donor → `BREEDING_NOT_READY`, no fee posted,
  no records.

## AR-04 (Medium) — sire/semen/nitrogen cannot reach timed AI
- Evidence: Night caller passes no insemination
  (`engine/labor-system.ts:830` → `advanceReproductionNight(next,clock,seed)`);
  `syncProtocolConception({args:{}})` (`advanced-reproduction.ts:253`) →
  `syncProtocolSireSelection` defaults `standard` (`livestock-genetics.ts:862`);
  `SEMEN_FEES_CENTS` (`livestock-ration.ts:534`) uncharged on this path.
- Fix: persist `sireId/semenSku/nitrogenTankLevelPct` on `SyncProtocolRecord`
  at booking (new optional booking args, schema-admitted) and pass as
  `insemination` in `#advanceReproductionNight`; charge the semen fee delta
  at booking.
- **+ regression:** book with `semenSku:'premium'` → conception chance uses
  0.75 baseline and fee differs by tier.
- **− regression:** book with unknown semen key → validation error, no record,
  no charge; default booking unchanged (0.68 standard).

## AR-05 (Medium) — lifetime 8-protocol cap never rolls off
- Evidence: `scheduleSyncProtocol` rejects when
  `protocols.length >= FOUNDATION_BOUNDS.maxSyncProtocols` (8,
  `engine/state/foundation-seams.ts:12`); completed records are retained, so a
  herd is permanently exhausted after 8 lifetime protocols. Within 365 days a
  failed-cycle cow can legitimately attempt more (7-day `co_synch` cycles).
- Fix: cap **incomplete + retained-completed-per-year** instead (e.g. count
  only `startedYearIndex === clock.yearIndex`), or prune completed records
  beyond a retention window while keeping ids monotonic via a persisted
  sequence. Keep invariant in `invariants-extra.ts` l.613 in step.
- **+ regression:** herd with 8 completed protocols in year 0 books a 9th in
  year 1 (and, under per-year counting, a 9th same-year attempt still fails
  cleanly if that is the chosen rule — assert chosen rule).
- **− regression:** 2nd incomplete protocol same herd → `PRECONDITION_FAILED`
  unchanged; cap breach → `RECORD_CAP_EXCEEDED`, no charge.

## AR-06 (Medium) — `succeeded` reported without pregnancy
- Evidence: `advanceReproductionNight` l.271-295 sets `succeeded` from the
  draw, then suppresses the `bred` mutation when the herd is no longer open.
- Fix: record `succeeded` = pregnancy established (draw success **and** bred
  mutation applied); add outcome field (`outcome:'conceived'|'failed'|'superseded'`)
  preserving the draw result for diagnostics.
- **+ regression:** natural breed during the wait → protocol completes with
  `superseded`, herd breeding untouched, status shows no false success.
- **− regression:** failed draw → `succeeded:false`, herd remains open,
  rebookable.

## AR-09 (Medium, economic) — NAV ignores pregnancy; late protocols are pure loss
- Evidence: `livestockNavValueCents` (`zone-observability.ts:306`) uses
  head/health/condition only; gestation 283d/147d (`livestock-breeding.ts:42`).
- Fix (product decision, agent-visible first): publish in
  `get_advanced_reproduction_status` the latest in-horizon conception day per
  herd and warn when `aiDay` exceeds it; optionally credit bred herds in NAV
  by expected calf value. Either change needs a scoring-policy version bump.
- **+ regression:** cow booked day 350 → status warns "cannot calve in-horizon";
  NAV (if credited) includes at-risk pregnancy value once.
- **− regression:** cow booked day 10 → no warning; horizon arithmetic
  unchanged for ewe (day 218 cut-off).

## AR-07 (Low) — invariants don't enforce repro id uniqueness/caps
- Evidence: `invariants-extra.ts` l.613-636 checks bounds/types only; no
  duplicate protocol/transfer id, `aiYearIndex`, donor≠recipient, or transfer
  count checks. ET id uniqueness relies on retention (resolved prompt item).
- Fix: extend that block: unique protocol ids per herd, unique transfer ids
  farm-wide, `donorHerdId !== recipientHerdId`, `aiYearIndex >= startedYearIndex`.
- **+ regression:** hand-built duplicate-id state → `TypeError` naming herd.
- **− regression:** valid 3-protocol/2-transfer state passes unchanged.

## AR-08 (Low) — orientation split across three reads
- Evidence: status tool omits protocol-free breedable herds and protocol
  catalogue/costs; `get_herd_status` lacks AI dates (stage 1 doc).
- Fix: status payload adds `breedableHerds[]` (open/ready, with
  `nextAction` + protocol catalogue from `SYNC_PROTOCOLS`) or document the
  three-read flow in the tool description.
- **+ regression:** fresh farm → status lists the breedable herd with
  `nextAction:'schedule_sync_protocol'`.
- **− regression:** farm with no livestock → empty lists, code `OK`, no throw.
