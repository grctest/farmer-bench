# Stage 3 — Arrival control (buy_livestock → arrivalStandstill → movement certificate / evasion)

**Stage verdict:** **Fully functional** (technical). Purchase movements are appended under a bounded high-water ledger, the six-day arrival standstill blocks quick resale, certificates are minted from persisted history, caller clear-flags are ignored, and the one legal evasion path (HPAI avian ban) leaves a persisted marker that is priced by the sale gate and movement-permit handler.

Evidence basis: source-verified; runtime not re-probed.

## Evidence matrix

| Gate | Public tool / action | Exact schema / args | Registration + availability | Evidence class | Result |
|---|---|---|---|---|---|
| Exposed | `buy_livestock` | Hand-written closed schema: `species` (union of ANIMAL_IDS except bees), `head` integer ≥1, optional `housing` confined|range, `housingId`, `lactating`, `lactationDay`, `daysBred`; `additionalProperties:false` | `livestock.ts#livestockToolEntries` order 81.1, `M/A/E`, no `available` (catalog-backed) | source-verified | Pass |
| Exposed | `manage_livestock action=movement` / `movement_permit` / `movement_paperwork` | Generated mutation schema; `action` free string; `certificateId` (ignored+echoed), `toPremisesId`/`destinationPremisesId`, `counterpartyId`, `head`/`headCount`, `unreported`, `animalIds`/`cohortId`/`tag` | `livestock.ts` order 81; aliases `FOLLOWUP_ACTION_HANDLERS` lines 1597-1599 | source-verified | Pass |
| Reachable | `buy_livestock` | Species within catalog caps (`HERD_CAPACITY_CAPS`), cash sufficient; no livestock-domain gate needed to buy the first herd | `registry-livestock-sales.ts#buyLivestockFromSales` | source-verified | Pass |
| Executed | Dispatcher → handler | `buyLivestock` → `buyLivestockFromSales` (dairy wrapper at `registry-livestock.ts` 3476-3510); movement → `movementFollowup` (`followups.ts` 144) → `issueMovementCertificate` (`movements.ts` 258) | source-verified | Pass (static) |
| Effective | Arrival standstill | `appendHerdMovement(kind:'purchase')` on buy; `arrivalStandstill` blocks `elapsed < 6` days (`livestock-husbandry.ts#arrivalStandstill` 1378-1427) | source-verified | Pass |
| Effective | Certificate identity | `certificateForHerd` returns newest certificate id from movements/`purchaseOnFile`, or `CERT-NATIVE-<id>` for never-arrived herds; caller label ignored | `livestock-movements.ts` 439-478, `followups.ts` 159-160 | source-verified | Pass |
| Effective | Evasion | `unreported` only for HPAI on layer/broiler; persists `evasionMarker` and fine posted once by movement handler + sale gate | `movements.ts#issueMovementCertificate` 303-363; `followups.ts` 283-287; `sale-gate.ts#postEvasionFine` | source-verified | Pass |
| Observable | Reads | `get_livestock_movements` pages records + certificate ids; `biosecurity:standstill` alert names that tool | `foundation.ts` 1108-1140; `observe-alerts.ts` 3226-3236 | source-verified | Pass |
| Settled/durable | Ledger | Purchase posts livestock debit / cash credit plus starter feed inventory debit; evasion fine posts fines debit + cash/AP credit once per movement id | `registry-livestock-sales.ts` 2131-2148; `sale-gate.ts` 385-447 | source-verified | Pass |
| Repeatable | n/a | High-water ids (`nextMovementId`, `movementCertificateId`), cap eviction preserves earliest purchase row | `movements.ts` 61-75, 108-124, 128-198 | source-verified | Pass |

## Complete trace

- **Public tool/action and exact schema:** as matrix. `get_livestock_movements` is generated read-only with `herdId`/`cursor`/`limit`; handler caps page at 1..200 via `movementPage`.
- **Registration and availability predicate:** `buy_livestock` `M/A/E`, no domain gate (so the opening layer herd can be supplemented or a first dairy herd bought); `manage_livestock` `M/A/E`, `available: state.livestock.length>0`, prerequisite livestock.
- **Handler:**
  - Purchase: `buyLivestock` (`registry-livestock.ts` 3476) wraps `buyLivestockFromSales` (`registry-livestock-sales.ts` ~2100+). For an existing same-species herd it calls `appendHerdMovement` with `kind:'purchase'` (2162-2194); for a new herd it constructs `premisesId: PREM-<herdId>` and appends the same row (2249-2262). Retired-herd stamps migrate on restock (2268-2285).
  - Movement: `movementFollowup` (`followups.ts` 144) strips caller `certificateId` into `ignoredCertificateId`, forwards only `IGNORED_MOVEMENT_CLEAR_FLAGS` as echo fields, calls `issueMovementCertificate` (181-199).
- **Engine mutation:**
  - `appendHerdMovement` (`movements.ts` 128-198) validates integer head and safe date, assigns `MV-<herd>-N` from a persisted high-water, trims to `HERD_MOVEMENT_CAP = 256` (line 57) but re-inserts the earliest purchase row (167-182), and refreshes `purchaseOnFile` retaining `certificateId` (183-192). **BF-03 of the prior audit is resolved in current source.**
  - `issueMovementCertificate` (`movements.ts` 258-410) checks arrival + disease standstill, withdrawal, positive integer head ≤ herd head; mints `MOV-<year>-<day>-<herd>-N` (high-water over certificate/movement ids, 108-124); appends `kind:'transfer'` with certificate id. Evasion branch requires `unreported===true && pathogen==='high_path_ai' && isAvianFlockSpecies(herd.speciesId)`, stamps `evasionMarker {pathogen, movementId, day, yearIndex}` (330-335).
  - `certificateForHerd` (439-478) accepts only certificates with `candidateOrdinal <= ordinal`; caller-supplied `certificateId` never enters the ledger.
  - `movementEvasionFromHerd` (484-511) reads the persisted marker first, then falls back to parsing the movement note `unreported movement under … standstill` — so the fine survives ring eviction. **BF-03 resolved.**
  - Fine: `postEvasionFine` (`sale-gate.ts` 339-448) posts `UNREPORTED_MOVEMENT_EVASION_FINE_CENTS = 25_000` (line 95) once via `livestockEvasionFineOnceKey(movementId)` and mirrors `extendedSystems.livestockEvasionFines[movementId]`. Called by both the movement-permit handler (`followups.ts` 284) and the sale gate (`sale-gate.ts` 741). **BF-02 of the prior audit is resolved in current source.**
- **Scheduler/Night caller:** none for certificate issuance (synchronous tool action). Night predation writes `kind:'death'` movements through the same `appendHerdMovement`, so the cap/earliest-purchase rule applies to all movement kinds.
- **Persisted state and invariants:** `herd.movements`, `herd.purchaseOnFile`, `herd.premisesId`, `herd.evasionMarker`, `extendedSystems.livestockEvasionFines`. `assertStateInvariants` → `assertUniqueIds`, `assertLivestock`, `assertExtendedSubSeams` (validates `livestockEvasionFines`).
- **Observation/alert:** `get_livestock_movements` returns `standstill`, page-local `certificates`, paged `movements`, `nextCursor`, `total` (`foundation.ts` 1117-1136). `herdDecisionProjection.standstill` publishes arrival days (`observe-alerts.ts` 4314-4317); `biosecurity:standstill` alert names `get_livestock_movements` (3226-3236).
- **Ledger/NAV settlement:** purchase `livestock` debit + `cash` credit + starter-feed `inventory` debit (`registry-livestock-sales.ts` 2131-2148); evasion fine `fines` debit + `cash`/`accounts_payable` credit with cash re-derived from the posted ledger (`sale-gate.ts` 426-432). NAV counts `herd.valueCents` and cash (`scoring.ts` 797-800, 839).
- **Exact source symbols:** `livestock.ts#livestockToolEntries`; `registry-livestock.ts#buyLivestock`, `#manageLivestock`; `registry-livestock-sales.ts#buyLivestockFromSales`; `registry-livestock-followups.ts#movementFollowup`, `#FOLLOWUP_ACTION_HANDLERS`; `livestock-movements.ts#appendHerdMovement`, `#issueMovementCertificate`, `#certificateForHerd`, `#movementEvasionFromHerd`, `#movementPage`, `#HERD_MOVEMENT_CAP`, `#IGNORED_MOVEMENT_CLEAR_FLAGS`; `livestock-husbandry.ts#arrivalStandstill`, `#ARRIVAL_STANDSTILL_DAYS`; `livestock-sale-gate.ts#postEvasionFine`.

## Outlet / contact-exposure checks

- **Unreported evasion:** limited to HPAI avian flocks. A contacted healthy avian flock at `toPremisesId` is stamped with a 30-day quarantine disease and an `EVASION_SPREAD` notice (`followups.ts` 288-332); an `AVIAN_EVASION` violation is recorded (334-354). Non-avian or non-HPAI standstills refuse the move outright (`movements.ts` 364-372).
- **Certificate identity:** state-derived, high-water, date-valid; caller label echoed in `ignoredArgs` (`followups.ts` 378-382, `movements.ts` 262, 97-105).
- **Quick-resale blocking:** enforced at the authoritative gate via `arrivalStandstill(herd.movements, ordinal, herd.purchaseOnFile)` (`sale-gate.ts` 516-530), before any mutation.
- **Notice enabling tool caveat:** the evasion/spread notices carry no `enablingTool` and are not in the notice-map (BF-BIO-05), but the sale-gate refusal codes do name the next step.
