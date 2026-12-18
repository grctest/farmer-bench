# Stage 5 — Standstill and sale gates (all outlets)

**Stage verdict:** **Partially functional.** The authoritative `livestockSaleGate` is invoked before mutation at every live-animal and livestock-product outlet, with `evasionFinePosted` echoed in rejection data (prior BF-01 resolved). Clinical sickness, arrival standstill, disease quarantine, bought-in quarantine, material-vector holds, withdrawal, deadstock, certificate and immature-batch checks are all state-derived. The geography-dependent checks (ASF/PRRS trace-back radius and HPAI control zone) are effectively dead from handlers and fail open for non-poultry herds (BF-BIO-01); the clinical-sick flag is not recoverable for untreated herds (BF-BIO-03).

Evidence basis: source-verified; runtime not re-probed.

## Evidence matrix

| Gate | Public tool / action | Exact schema / args | Registration + availability | Evidence class | Result |
|---|---|---|---|---|---|
| Exposed | `manage_livestock action=sell` | `manage_livestock`, `M/A/E`, livestock domain | `livestock.ts` order 81 | source-verified | Pass |
| Exposed | `sell_product` | Generated mutation schema; `productId`, `quantity`, `inventoryLotId`, `head`/`headCount`, `schedulePickup`, `pickupDay`, channel | `registry/markets.ts#marketsToolEntries`; livestock-only gate also exposed for value-added inventory (`registry.ts` 1074-1077) | source-verified | Pass |
| Exposed | `cull_livestock` | `animalCareToolEntries` | `registry/animal-care.ts#animalCareEntries` | source-verified | Pass |
| Exposed | `process_livestock` / `send_to_processing` | `markets.ts`, `registry-livestock-depth.ts` | source-verified | Pass |
| Exposed | auction / processor delivery | `manage_livestock action=processor_queue`, `manage_livestockDepth` auction | `livestock.ts`, `registry-livestock-depth.ts` | source-verified | Pass |
| Reachable | All | `livestockSaleGate` runs before head/cash/inventory mutation; rejection returns gate state | 7 call sites enumerated below | source-verified | Pass |
| Executed | Gate | `livestockSaleGate(state, input)` with `ordinal`, `currentTick`, optional `animalIds`, `allowImmatureLiveSale`, `evasion`, `distanceToInfectedPremisesMiles` | `livestock-sale-gate.ts` 471-755 | source-verified | Pass for 9 of 11 checks; **Fail BF-BIO-01/BF-BIO-03** |
| Effective | Mutation | Every handler returns before `removeHeadAndValue`/ledger/posting when `!gate.allowed`; fine posted once via `postEvasionFine` | source-verified | Pass |
| Observable | Codes | `LIVESTOCK_SALE_GATE_CODES` + `livestockSaleEnablingTool(code)`; each outlet echoes reason, enablingTool, daysRemaining/pathogen/certificate/withdrawal cause, `evasionFineCents` | source-verified | Pass |
| Settled/durable | Ledger | Evasion fine once-keyed; no cash/head mutation on rejection; summary invariants each tick, full `assertStateInvariants` at night close (or every tick with `validateAlways`) | source-verified | Pass |
| Repeatable | n/a | Retry after clearing the named enabling tool works; gate has no one-shot marker except the fine | source-verified | Pass (static) |

## All-outlet gate parity (source-verified call sites)

| # | Outlet | Source symbol | Passes gate before mutation? | Echoes `evasionFinePosted`? |
|---|---|---|---|---|
| 1 | `manage_livestock action=sell` live head | `registry-livestock.ts#liveHeadSaleGateBlock` lines 2640-2693, called from `sellLivestock` 2720+ | Yes (`allowImmatureLiveSale:true`) | Yes (2686-2688) |
| 2 | Product sale structural check | `registry-livestock-sales.ts#livestockProductGateBlock` lines 393-464 | Yes | Yes (457-459) |
| 3 | Product sale with processor pickup/head removal | `registry-livestock-sales.ts` 1392-1434 | Yes | Yes (1427-1429) |
| 4 | `cull_livestock` | `registry/animal-care.ts` 1283-1314 | Yes | Yes (1309-1311) |
| 5 | `send_to_processing` | `registry/markets.ts` 1533-1565 | Yes | Yes (1560-1562) |
| 6 | Auction / live sale (depth) | `registry-livestock-depth.ts` 285, 528 | Yes | verified present in depth handlers |
| 7 | Additional live-head gate wrapper | `registry-livestock-sales.ts` 419 (product species loop) | Yes | Yes |

This resolves prior **BF-01** in current source: `livestockSaleGate` is called before mutation at every livestock sale outlet with `evasionFinePosted` echoed.

## Gate order and behaviour (exact, `livestock-sale-gate.ts` 471-755)

1. **Clinical sickness** (505-514) — `isClinicallySick(herd)` reads only persisted flag; hard refusal `CLINICAL_SICK_CODE`. **Not recoverable for untreated herds (BF-BIO-03).**
2. **Arrival standstill** (516-530) — `arrivalStandstill(herd.movements, ordinal, herd.purchaseOnFile)`, 6 days (`livestock-husbandry.ts#ARRIVAL_STANDSTILL_DAYS = 6`), returns `daysRemaining`.
3. **Disease quarantine** (531-540) — `herdQuarantined(herd)`.
4. **Bought-in quarantine** (541-553) — `quarantineUntilDay > ordinal`; `quarantine_herd` defaults 14 days, cap 90 (`registry-livestock-sales.ts` 1685-1719).
5. **Material-vector episodes** (554-592) — confirmed farm-level episode or fresh pending marker blocks via `activeMaterialVectorEpisode`/`materialVectorEpisodeOrdinal`.
6. **Geography checks** (593-646) — see BF-BIO-01 below.
7. **Withdrawal** (648-666) — `saleGateForHerd(herd, herd.treatments ?? [], currentTick, animalIds)`; longest outstanding course; `animalIds` scoped to treated individuals; codes `WITHDRAWAL_BLOCKED`/`WITHDRAWAL_ACTIVE`/`COHORT_MIXED_WITHDRAWAL`/`ANIMAL_NOT_FOUND`.
8. **Deadstock** (668-685) — individual rows with status/healthStatus dead; cannot be sold; enabling tool `manage_livestock action:depopulate`.
9. **Certificate** (687-697) — `certificateForHerd(herd, ordinal) === null` → `CERTIFICATE_REQUIRED`.
10. **Maturity** (699-738) — broiler `BROILER_MIN_MARKET_DAYS = 49` and weight, unless `allowImmatureLiveSale`; checked last so hard gates win.
11. **Evasion fine** (740-754) — `postEvasionFine(state, input.evasion ?? movementEvasionFromHerd(herd))`; fine posted once by movement id; sale allowed with `evasionFineCents`/`evasionFinePosted`.

## BF-BIO-01 — geography checks are caller-fed and fail open for non-avian herds

- `LivestockSaleGateInput.distanceToInfectedPremisesMiles` (line 284) is the only way a *positive* distance enters the gate. A full `src` grep finds **no handler that supplies this field** — all seven call sites pass only `herd`, `ordinal`, `currentTick`, optional `animalIds`/`allowImmatureLiveSale`.
- The fallback `persistedZoneDistanceMiles(herd, source)` (lines 450-463) returns only `0` (same premises / explicit movement link) or `undefined`; it never resolves a cross-premises distance.
- `activeZone` (593-602) only picks up herds with `controlZoneMiles !== undefined` (HPAI poultry). ASF/PRRS `standstillRadiusMiles` never populates `activeZone`, so `persistedZoneDistanceMiles(herd, undefined)` returns `undefined` and `insideStandstillRadius` is never reached for a swine trace-back radius — **the ASF/PRRS radius is published but never enforced at any sale outlet**.
- The fail-closed branch (633-646) fires only when `distanceMiles === undefined`, `activeZone !== undefined` **and** `isAvianFlockSpecies(herd.speciesId)` (layer/broiler only). A beef/swine/dairy herd inside a reported HPAI control zone with unresolved distance is **not** blocked. This matches the prompt's "Still open (Medium)" lead, and is broader in source: no handler ever supplies the distance.
- `insideStandstillRadius`/`insideControlZone` (`livestock-reportable.ts` 115-145) are correct pure helpers; the defect is the absence of a live distance resolver/caller.

## BF-BIO-03 — clinical-sick recovery never completes without a treatment record

- `deriveClinicalSick` (`livestock-health.ts` 81-97) returns `false` only when `recoveryComplete === true`; otherwise returns `critical || input.clinicalSick === true`. Once the flag is set it stays set unless recovery completes.
- `clinicalRecoveryComplete` (`livestock-health.ts` 128-141) returns `false` when `treatments.length === 0`.
- Night writer `livestock-tick.ts#advanceHerdForTick` passes `recoveryComplete = diseaseAdvance.newInfection === null && clinicalRecoveryComplete(herd, ticks)` (1751-1754).
- Therefore an untreated herd that was flagged clinical (severity ≥0.5, prevalence >10, condition ≤2, health ≤30, or failed treatment — bounds at 54-60) remains flagged forever after the disease itself clears, and every outlet refuses it with `CLINICAL_SICK`. A treatment course with completed withdrawal is the only escape. This contradicts `lat.md/livestock-systems.md` 47-49 ("completed recovery clears it only after every treatment course clears withdrawal"), which is vacuously true for zero treatments.

## Enabling tools and rollback

- `livestockSaleEnablingTool(code)` (`sale-gate.ts` 124-137): CLINICAL_SICK → `manage_livestock action:treat`; STANDSTILL/CONTROL_ZONE/QUARANTINE → `manage_livestock action:standstill_status`; CERTIFICATE_REQUIRED → `manage_livestock action:movement`; DEADSTOCK → `manage_livestock action:depopulate`; IMMATURE → `manage_livestock action:feed`.
- Rejections return `state: gate.state` (which may carry the posted evasion fine) and do not call `removeHeadAndValue`, `postLedgerEntry` for proceeds, or inventory mutation — verified at all seven call sites.

## Exact source symbols

`livestock-sale-gate.ts#livestockSaleGate`, `#LIVESTOCK_SALE_GATE_CODES`, `#livestockSaleEnablingTool`, `#postEvasionFine`, `#livestockEvasionFineOnceKey`, `#persistedZoneDistanceMiles`, `#procedureAdjustedSaleCents`; `livestock-reportable.ts#insideStandstillRadius`, `#insideControlZone`; `livestock-health.ts#isClinicallySick`, `#deriveClinicalSick`, `#clinicalRecoveryComplete`, `#withdrawalTicksRemaining`; `livestock-cohorts.ts#saleGateForHerd`; `livestock-movements.ts#certificateForHerd`, `#movementEvasionFromHerd`; `livestock-husbandry.ts#arrivalStandstill`, `#arrivalStandstillDays`.
