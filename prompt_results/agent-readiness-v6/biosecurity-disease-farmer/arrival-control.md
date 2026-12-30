# Stage 3 — Arrival control

Question: does a purchase create an arrival standstill, can a movement
certificate be issued without accepting caller paper, and are unreported moves,
destination contact exposure, evasion fines and quick-resale blocking real?

## Stage verdict

**Partially functional (source-verified)** — the purchase → standstill →
certificate loop is exposed and reaches persisted state, but the evasion fine is
not disclosed on a successful sale (BD-5) and there is a head-removal exit that
skips all of these gates (BD-1). No runtime probe was run.

## Gate matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | yes — `buy_livestock` (`M/A/E`, `livestock`), `manage_livestock` movement / movement_permit / movement_paperwork, `get_livestock_movements` | `livestock.ts:143-190`; `registry-livestock-followups.ts:1599-1603` |
| Reachable | yes — `buy_livestock` has no herd predicate; movement requires a herd | `livestock.ts:143-190`; `livestock.ts:137-138` |
| Executed | yes — `buyLivestock` appends a `purchase` movement; `movementFollowup` calls `issueMovementCertificate` and persists a transfer row + certificate id | `registry-livestock-sales.ts:2293,2384`; `livestock-movements.ts:258` |
| Effective | yes — `arrivalStandstill` reads the latest purchase ordinal and blocks 6 days; `certificateForHerd` requires a persisted certificate; the sale gate rejects `STANDSTILL_BLOCK` and `CERTIFICATE_REQUIRED` | `livestock-husbandry.ts:1420`; `livestock-movements.ts:439`; `livestock-sale-gate.ts:553,758` |
| Observable & recoverable | partial — `get_livestock_movements` and `get_herd_status.standstill` expose the arrival block; a blocked sale names `manage_livestock action:movement`; the evasion fine is not echoed on the success path (BD-5) | `livestock-sale-gate.ts:139-146`; `registry-livestock-sales.ts:462` |
| Settled & durable | yes — the certificate id is minted from a high-water mark over persisted rows; the earliest purchase row survives `HERD_MOVEMENT_CAP` eviction | `livestock-movements.ts:57,128,226` |
| Repeatable | yes — 30-day standstill orders and 6-day arrival blocks count down on the Night tick | `livestock-disease.ts:246`; `livestock-husbandry.ts:1455` |

## Traces

### `buy_livestock` (`M/A/E`)

| Field | Value |
|---|---|
| Schema | `{species, head, housing?, housingId?, facilityId?, lactating?, lactationDay?, daysBred?}` (`livestock.ts:152-190`) |
| Handler | `buyLivestock` (`registry-livestock-sales.ts:1943`) — species/cap/housing gates, catalog price, `appendHerdMovement(kind:'purchase')` at `:2293` / `:2384`, `premisesId: PREM-<herdId>` |
| Engine mutation | adds a `purchase` row with no certificate id; `appendHerdMovement` derives `purchaseOnFile` (`livestock-movements.ts:190-206`) |
| Arrival block | `arrivalStandstill(movements, ordinal, purchaseOnFile)` blocks for `ARRIVAL_STANDSTILL_DAYS = 6` from the latest purchase (`livestock-husbandry.ts:1405,1420`) |
| Quick-resale effect | the sale gate returns `STANDSTILL_BLOCK` during the 6 days; afterwards a certificate is still required (below) |
| Evidence class | source-verified |

### `manage_livestock action=movement|movement_permit|movement_paperwork` (`M/A/E`)

| Field | Value |
|---|---|
| Aliases | all three route to `movementFollowup` (`registry-livestock-followups.ts:1599-1603`) |
| Schema | `head`/`headCount`, `toPremisesId`/`destinationPremisesId`, `counterpartyId`/`buyerId`, `note`, `unreported`, `animalIds`/`cohortId`/`tag`; a caller `certificateId` is echoed in `ignoredArgs` (`followups.ts:156-166`) |
| Handler | `movementFollowup` (`followups.ts:144`) → `issueMovementCertificate` (`livestock-movements.ts:258`) |
| Certificate identity | `movementCertificateId` builds `MOV-<year>-<day>-<herd>-<n>` from a persisted high-water mark, never a caller label (`livestock-movements.ts:104-124`) |
| Refusals | `standstill` when `disease.quarantined` or `arrival.blocked`; `withdrawal` via `checkLivestockSaleAllowed`; head must be a positive safe integer ≤ herd head |
| Persisted state | appends a `transfer` row carrying the certificate id and destination |
| Observation | `get_livestock_movements` (paginated); `get_herd_status.standstill` |
| Evidence class | source-verified |

### Unreported movement / evasion / contact exposure

| Field | Value |
|---|---|
| Admissibility | `unreported: true` only allows a move when `pathogen === 'high_path_ai'` and the species is `layer` or `broiler` (`livestock-movements.ts:306-334`); any other standstill still refuses |
| Evasion marker | `herd.evasionMarker = {pathogen, movementId, day, yearIndex}` persisted on the herd (§7.3 fix) |
| Evasion fine | `postEvasionFine` posts `UNREPORTED_MOVEMENT_EVASION_FINE_CENTS = 25,000` once per movement id (`livestock-sale-gate.ts:98,350`); the `movementFollowup` posts it immediately (`followups.ts:286`) |
| Destination contact | if `toPremisesId` matches another farm herd's premises, that herd is stamped with `disease: {pathogen, severity:0.6, daysRemaining:30, quarantined:true}` and an `EVASION_SPREAD` notice (bird-scoped) (`followups.ts:299-345`) |
| Consequences | `AVIAN_EVASION` notice + violation; the marker is read by `movementEvasionFromHerd` and forfeits depopulation indemnity (`followups.ts:573`) |
| Defect | the fine is posted on the allowed sale gate path but the success payloads do not echo it (BD-5) |
| Evidence class | source-verified |

## Notes

- A freshly bought herd cannot sell without issuing a movement certificate:
  `certificateForHerd` returns `null` when a purchase row has no certificate
  (`livestock-movements.ts:439-481`), which the sale gate reports as
  `CERTIFICATE_REQUIRED` (`enablingTool: manage_livestock action:movement`).
  After the 6-day arrival standstill, a `movement` call issues the first
  certificate and unblocks the sale. This is the documented workflow
  (`lat.md/livestock-systems.md` §Movement, processing, and reportables).
- A never-arrived opening herd self-certifies as `CERT-NATIVE-<herdId>`.
- `head` is not deducted by a movement certificate; it is a permit record, and
  a live sale still removes head through the sale path.

