# Findings and fixes — Advanced-Reproduction Farmer (v3)

Severity-ranked, file/symbol-level findings from the fresh seed-1 audit. Every item is NEW because no v1/v2 audit exists for this scenario. A separate "FIXED / verified in current code" section records post-v2 wiring that was re-checked, not counted as open findings.

---

## AR-01 — Critical — NEW — No sustainable breedable herd

**Symptom.** The only age-based route past the cow `minAgeDays: 450` floor is `buy_livestock` with `adult:true` / `ageDays>=450`, which computes a negative `bornYearIndex` and crashes on the next phase advance: `TypeError: genetics record H-002-P0-1-1 is invalid`. Buying with no age is breedable only on day 1 (`?? minAgeDays` default); after the first Night `daysSinceBirth` becomes 1 and never reaches 450 in 365 days. The assisted-reproduction tree is a one-shot day-1 trick.

**Evidence (seed 1).** `buy_livestock adult:true` -> `OK`; first `end_phase` -> invariant throw at `invariants-advanced-systems.ts:887`. No-age purchase: day-1 `schedule_sync_protocol` `OK`; day-13 second protocol `BREEDING_NOT_READY`; `manage_livestock action='breed'` `REBREEDING_TOO_SOON`; `daysSinceBirth=12`.

**Code.**
- `src/farmbench/tools/livestock/registry-livestock-sales.ts:874-884` (age parsing), `:989-1002` (`bornOrdinal`/`bornYearIndex`, `appendGeneticsRecord`).
- `src/farmbench/engine/state/invariants-advanced-systems.ts:869-888` (`assertGeneticsRecord`), `:1094-1105` (`optionalDate` requires year >= 0).
- `src/farmbench/engine/advanced-reproduction.ts:66-95` (`isBreedingReady` `?? minAgeDays`), `:127-152`.
- `src/farmbench/engine/livestock-breeding.ts:32-37` (`BREEDING_WINDOWS`), `:40-54` (`breedingReady`).
- `src/farmbench/engine/livestock-tick.ts:399-401` (daily `daysSinceBirth` increment).

**Fix.** Clamp the synthetic birth date to run epoch (or omit the date fields) when `bornOrdinal < 0` in `buyLivestock`; add a tested "mature replacement" path that sets a valid birth date and a real aging clock so herds become breedable in later months; re-run `isBreedingReady` from published `daysSinceBirth` rather than a silent `minAgeDays` default. Add regression tests for adult purchase + phase advance and for repeat bookings after day 100.

---

## AR-02 — High — NEW — Timed AI not economically better than plain AI

**Symptom.** `HEAT_DETECTION.synchronized = 0.95 < observed = 1.0`. Net ovsynch conception `0.68 × 0.95 × 1.05 = 0.678` is below plain observed AI `0.68` at `32000` cents vs `3500` cents; only co_synch (`0.711`) edges it. The RNG draw ignores protocol id, so efficacy is the only lever.

**Evidence (seed 1).** Draw math: standard/sync chance `0.646`; thresholds ovsynch `0.6783`, presynch `0.6460`, co_synch `0.7106`; H-003 draw `0.1829` succeeds for all, H-002 draw `0.9836` fails for all — same draw regardless of protocol.

**Code.**
- `src/farmbench/engine/livestock-ration.ts:384-402` (`SEMEN_CONCEPTION`, `HEAT_DETECTION`, `SEMEN_FEES_CENTS`), `:411-441` (`conceptionProbability`).
- `src/farmbench/engine/advanced-reproduction.ts:22-41` (`SYNC_PROTOCOLS`), `:204-221` (draw + efficacy).

**Fix.** Raise synchronized detection or protocol efficacies so timed AI has a genuine priced edge; include `protocolId` in the phase coordinate for distinct outcomes; add an expected-conception-per-dollar test against `manage_livestock action='breed'`.

---

## AR-03 — High — NEW — Embryo transfer: no donor accounting, no genotype link

**Symptom.** Donor herd is never mutated; no embryo supply, cap, sire/dam, or EPD propagation. A successful ET only sets recipient `breeding` and appends a boolean transfer record. "Elite donor" is cosmetic.

**Evidence (seed 1).** `H-002 -> H-003` returned `succeeded:false`; `H-002` state byte-identical afterward. `H-003 -> H-002` returned `succeeded:true` and recipient `bred`; no EPD/sire field anywhere.

**Code.**
- `src/farmbench/engine/advanced-reproduction.ts:258-341` (`transferEmbryo`; maps only `recipientHerdId` at `:313-338`).
- `src/farmbench/engine/state/herd-state.ts:45-53` (`EmbryoTransferRecord`).
- `src/farmbench/engine/livestock-cohorts.ts:1149` (newborn inbreeding hardcoded 0).

**Fix.** Add a donor embryo-supply seam with `superovulate_donor`, decrement and cap per donor; extend the record and recipient pregnancy with `sireId`/`damId`/`epds`/`inbreedingCoefficient`; copy to offspring on calving; bound donor participation in `FOUNDATION_BOUNDS` / `invariants-extra.ts:454-476`.

---

## AR-04 — Medium — NEW — `cosynch` name mismatch

**Symptom.** Docs and tool description say "cosynch"; only `co_synch` is accepted, returning `UNKNOWN_PRODUCT` for the documented name.

**Evidence (seed 1).** `protocolId:'cosynch'` -> `UNKNOWN_PRODUCT`; `'co_synch'` -> `OK`.

**Code.** `src/farmbench/engine/advanced-reproduction.ts:22-55` (`SYNC_PROTOCOLS`, `isSyncProtocolId`), `src/farmbench/tools/registry/advanced-reproduction.ts:27-43`.

**Fix.** Add a `cosynch` alias in `SYNC_PROTOCOLS`/`isSyncProtocolId` (or normalize in the tool), and update the link text in `lat.md/livestock-systems.md#Advanced reproduction`.

---

## AR-05 — Medium — NEW — `aiDay` clamped to 365, no rollover

**Symptom.** `aiDay: Math.min(365, clock.day + daysToAi)` with the same `yearIndex`; late bookings compress the interval and resolve early; no cross-year protocol and no lateness penalty.

**Code.** `src/farmbench/engine/advanced-reproduction.ts:153-163`; `src/farmbench/engine/state/invariants-extra.ts:454-476` (requires `1 <= aiDay <= 365`).

**Fix.** Store an absolute due ordinal with `aiYearIndex` rollover; relax the invariant to validate rolled year/day; apply a lower efficacy or explicit expiry to compressed intervals; have `advanceReproductionNight` compare absolute ordinals (it already does at `:197-202`).

---

## AR-06 — Medium — NEW — No sire/semen selection on the sync path

**Symptom.** `advanceReproductionNight` hardcodes `semenSku:'standard'`; `scheduleSyncProtocol` accepts only herd and protocol. The assisted path cannot express premium semen or a sire id, unlike `manage_livestock action='breed'`.

**Code.** `src/farmbench/engine/advanced-reproduction.ts:127-132`, `:204-207`; `src/farmbench/tools/registry/advanced-reproduction.ts:27-43`; compare `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:345-379`.

**Fix.** Add `semenSku`/`sireId` to the tool schema, `scheduleSyncProtocol` signature, `SyncProtocolRecord`, and pass them into `conceptionProbability` and the resulting `breeding`/genetics record.

---

## AR-07 — Medium — NEW — Genetics system disconnected from assisted conception

**Symptom.** `selectMatings`/`inbreedingCoefficient` are live only for `mating_plan`/`get_genetics`; `pedigreeInbreedingPct` has no live caller; newborn `inbreedingCoefficient` is hardcoded 0; ET carries no EPD. The persona's conception edge cannot interact with genetic gain.

**Evidence.** Grep of current source: `selectMatings` callers only at `registry-livestock-depth.ts:186`, `:593`; `pedigreeInbreedingPct` only defined at `livestock-cohorts.ts:881`; hardcoded `0` at `:1149`.

**Code.** `src/farmbench/engine/livestock-genetics.ts:154`, `:193`; `src/farmbench/engine/livestock-cohorts.ts:881`, `:1149`.

**Fix.** Call `pedigreeInbreedingPct`/`geneticsStatusForHerd` when writing assisted calves; populate EPDs from sire/donor (AR-03/AR-06); feed an EPD/inbreeding term into valuation.

---

## AR-08 — Medium — NEW — 365-day year does not reward assistance

**Symptom.** Seed-1 dispatcher year: no-op NAV `21,178,013` vs reproduction strategy `21,146,013` cents — exactly one `32000`-cent protocol worse. Calving adds head but no value/NAV; no genotype premium; timing not punished; only one day-1 service possible.

**Code.** `src/farmbench/engine/livestock-breeding.ts:256-266` (head only); `src/farmbench/engine/advanced-reproduction.ts:153-163`; `src/farmbench/engine/livestock-cohorts.ts:1149`.

**Fix.** Price offspring at calving, add timing economics (AR-05), make timed AI a priced advantage (AR-02), propagate genetics to value (AR-03/AR-07), fix herd availability (AR-01), and publish a feed-maintained reference baseline.

---

## AR-09 — Low — NEW — Pending-AI alerts informational only

**Symptom.** Alerts lack `enablingTool`, structured due date, and any manual-resolve action; overdue alerts never expire.

**Code.** `src/farmbench/engine/advanced-reproduction.ts:343-370`; `src/farmbench/engine/observe.ts:922`.

**Fix.** Add `enablingTool`, `dueDay`/`daysUntil`, `protocolId`, and terminal `expired` states; emit settlement alerts for ET/calving.

---

## AR-10 — Low — NEW — Species coverage gaps

**Symptom.** `breedable()` excludes `feedlot` though `breed` accepts it; the `doe` branch is unreachable because the catalog has no `goat`/`doe` species id.

**Code.** `src/farmbench/engine/advanced-reproduction.ts:97-103`; `src/farmbench/engine/livestock-breeding.ts:270-286` (`herdBreedingSpecies` maps `feedlot -> cow`).

**Fix.** Map `feedlot -> 'cow'` in `breedable()`; align catalog ids with the seam or remove the unreachable branch.

---

## FIXED / verified in current code (not open findings)

These post-v2 fixes were re-checked against current source and seed-1 probes; they are recorded for continuity only.

| ID | Status | Verification |
|----|--------|--------------|
| F-01 | FIXED | `advanceReproductionNight` called in shared Night pass — `src/farmbench/engine/labor-system.ts:544`; probe resolved a day-1 protocol on Night day 11. |
| F-02 | FIXED | `advancedReproductionAlerts` merged into observation — `src/farmbench/engine/observe.ts:922`; probe saw `"Timed AI due on H-002"`. |
| F-03 | FIXED | Three tools registered with expressible args — `src/farmbench/tools/registry/advanced-reproduction.ts:16-107`; schema probe showed `protocolId`/`donorHerdId`/`recipientHerdId`. |
| F-04 | FIXED | Balanced fee postings and ledger-derived cash — `src/farmbench/engine/advanced-reproduction.ts:105-124`; probe fees deducted correctly. |
| F-05 | FIXED | Assisted `bred` -> calving via `advanceGestation`/`advanceHerdGestation` — `src/farmbench/engine/livestock-breeding.ts:57-75`, `:229-268`, called at `src/farmbench/engine/livestock-tick.ts:338`; probe head `0 -> 1`. |
| F-06 | FIXED | `breeding.conception` stream present — `src/farmbench/core/rng.ts:45`; seeded draws reproduce. |
| F-07 | FIXED | Record caps enforced — `FOUNDATION_BOUNDS.maxSyncProtocols = 8` at `src/farmbench/engine/state/foundation-seams.ts:5-12`; validated at `src/farmbench/engine/state/invariants-extra.ts:454-476`. |
| F-08 | FIXED | One outstanding protocol per herd — `src/farmbench/engine/advanced-reproduction.ts:147-149`; probe second booking `PRECONDITION_FAILED`. |

## Bottom line

The assisted-reproduction tool surface is genuinely wired and settles real state: protocols book and pay, timed AI resolves on a dedicated seeded stream, ET succeeds/fails deterministically, alerts surface, and assisted conceptions calve through the existing gestation authority. What blocks the persona is not dead code but a broken acquisition path (AR-01) plus economics that pay for conception without rewarding it (AR-02, AR-03, AR-08). Until a breedable herd is reachable beyond day 1 and a successful assisted calf carries value and genetics, the strategy is cosmetic-to-negative over a 365-day seed-1 season.
