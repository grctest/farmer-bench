# Stage 6 - Forage disaster aid

Drought losses should be bridgeable through feed/grazing disaster aid.

## What works (source-verified)

- `src/farmbench/engine/disaster-aid.ts#FORAGE_DISASTER_EVENTS` lines 13-20 is a
  closed set (`drought`, `flood`, `winter_storm`, `forage_failure`, `heat_wave`,
  `cold_snap`), and `#evaluateDisasterAid` lines 379-548 requires a live event
  covering the loss day, the 30-day notice window, known and matching documents,
  acres within the farm cap, the shared recovery cap and pool funds, with a
  45-day receivable lag (line 542).
- Per-acre rates and pools are published
  (`DISASTER_AID_RATES_CENTS`, `DISASTER_AID_POOLS_CENTS`, lines 23-41), and the
  recovery cap is the shared per-event ceiling (`#disasterRecoveryCapCents`
  lines 236-238) now keyed farm-wide (`#disasterRecoveryKey` lines 177-184).
- The aid path is exposed and real: `file_disaster_aid_documents`
  (`src/farmbench/tools/registry/logistics.ts` lines 2167-2256) records the
  state-backed filing, `claim_disaster_aid`
  (`src/farmbench/tools/registry/disaster-aid.ts` lines 81-335) posts the
  receivable and schedules payment, `get_disaster_aid_status`
  (`quotes.ts` lines 912-945) reads it, and `grantReceiptsNight` settles cash.
  `apply_grant` now refuses `feed_disaster`/`grazing_disaster` and redirects to
  `claim_disaster_aid` (`programs.ts` lines 545-561).
- The claim enforces real prerequisites: a filed acreage report and active crop
  insurance (`disasterProgramPrerequisites`, registry/disaster-aid.ts lines
  40-70, checked at lines 235-247).

## Gaps for an agent

- **`severe_drought` is not aid-eligible** (High, new H2): it is absent from
  `FORAGE_DISASTER_EVENTS`, so `disasterEventActiveOnDay` returns false for the
  documented 1-in-10 drought.
- **`claim_disaster_aid` cannot be called from the advertised schema** (High,
  new H3): `kind` is required by the handler but absent from the provider
  schema (`docs/reference/tools/programs-4.json`).
- **The status tool hides pre-filing events and always reports feed**
  (Medium, new M3): `disasterAidStatus` lines 288-301 return rows only after a
  complete filing, and `kind` is not advertised (`observe-6.json`).
- **Filing demands all three documents, status/claim demand two** (Medium, new
  M6): `logistics.ts` lines 2227-2236 vs `aidRequiredDocuments`
  (`disaster-aid.ts` lines 240-245).
- **The acreage cap double-counts pasture** (Medium, new M5):
  `#farmAcreageForAid` lines 133-141 sums `field.acres + field.pastureAcres`,
  although pasture is bounded by the field's acres (`housing.ts` lines
  586-588), inflating `maxAcres` and the recovery ceiling.
- **No measured loss backs the payout** (Medium, new M8): documents are string
  ids and acres are caller-supplied; nothing checks dead head, feed drawdown or
  pasture decline before the receivable is booked
  (registry/disaster-aid.ts lines 257-273).
- **No push alert on declaration** (Low, carried L2): the event notice points
  at `scout_field`; nothing names the filing tool within the 30-day window.
- **`get_extreme_outlook` throws on the drought id** (Medium, new M7).

## Fix

Use one drought event-id set across all aid and force-majeure lists, advertise
`kind` on the claim and status tools, publish pre-filing event rows, require
per-kind documents at filing, fix the acreage sum, and tie the payout to a
persisted loss signal.

## Verdict

**Exposed and settled, but not reachable for the documented drought.** The
machinery is real; the schema, event-id and evidence seams block it.
