# Findings and fixes

Re-derived 2026-12-29 from current `src/farmbench` for
`prompts/scenario-prompts/70-advanced-reproduction-farmer.md`. Evidence class
`source-verified` only; no runtime probe.

Rank: **Critical** (core-loop blocker / corruption / crash / money mint),
**High** (advertised capability dead / materially misleading / exploitable /
major compliance gap), **Medium** (partial mechanic / hidden state / material
friction), **Low** (localized schema/doc/helper drift).

## Open findings

### AR-03 — High — Embryo-transfer donor genetics are never applied on the live Night calving path

- **Evidence (source-verified):** `transferEmbryo` stamps
  `herd.embryoDonorGenetics` (`engine/advanced-reproduction.ts#transferEmbryo`),
  but the automatic calving path (`engine/livestock-breeding.ts#advanceHerdGestation`)
  clears that stamp without writing any genetics record. The default
  `individual` detail birth (`engine/livestock-detail-tick.ts#...calveAnimals`)
  does not pass the donor EPDs, and the only caller of
  `engine/livestock-cohorts.ts#writeHerdCalvingGenetics` is the manual
  `manage_livestock action=calving` handler
  (`tools/livestock/registry-livestock-husbandry.ts:1564`).
- **Impact:** `lat.md/livestock-systems.md` claims the eventual calf inherits
  the donor's EPDs/inbreeding; on the default automatic path it does not.
- **Fix:** pass `embryoDonorGenetics` through the Night calving path — e.g. add
  donor EPDs to the `calveAnimals` input in `livestock-detail-tick.ts`, and
  route the herd-detail birth through `writeHerdCalvingGenetics`; keep clearing
  the stamp once consumed.
- **Regression (positive):** ET success then Night calving yields a calf
  genetics record with donor EPDs, `damId = donorHerdId`, and
  `inbreedingCoefficient = donor.inbreedingPct`.
- **Regression (negative):** a naturally bred calf does not receive donor EPDs;
  a timed-AI calf without a sire does not either.

### AR-04 — Medium — Embryo transfers have a global lifetime cap of 8, no pruning, and a one-sided donor trail

- **Evidence (source-verified):** `engine/advanced-reproduction.ts#transferEmbryo`
  rejects `globalTransfers >= FOUNDATION_BOUNDS.maxEmbryoTransfers` (8) across
  all herds, with no archival/pruning (unlike sync protocols). The transfer
  record is appended only to the recipient; the donor herd gets no record and no
  use gate (can be bred/lactating), and no flush/embryo cost. In
  `engine/state/invariants-extra.ts` the `transfers` array has no length or
  uniqueness bound.
- **Impact:** a second season/cycle cannot use ET; donor use is invisible and
  unconstrained; invariants do not protect the cap.
- **Fix:** prune/archive completed transfers like `scheduleSyncProtocol` and
  enforce the bound per herd (or per year) in both writer and
  `invariants-extra.ts`; record a donor-side usage entry and a donor readiness
  gate; add a sibling fix covering `transfers` ids.
- **Regression (positive):** a 9th transfer succeeds after pruning; the donor
  shows the usage and a non-ready donor is refused.
- **Regression (negative):** an invariant sweep rejects a persisting >cap
  transfer list and a duplicate transfer id.

### AR-01 — Medium — Advertised `cosynch` id is rejected and no tool publishes the protocol catalogue

- **Evidence (source-verified):** `SYNC_PROTOCOLS` keys are `ovsynch`,
  `presynch`, `co_synch`; `isSyncProtocolId` uses `Object.hasOwn`. The tool
  description in `tools/registry/advanced-reproduction.ts` and
  `lat.md/livestock-systems.md` say `cosynch`. Passing `cosynch` returns
  `UNKNOWN_PRODUCT`. `get_advanced_reproduction_status` returns only recorded
  protocols, not `SYNC_PROTOCOLS` (ids, days, cost, efficacy).
- **Impact:** an agent following discoverable help fails to book; costs/interval
  cannot be learned from the tool surface.
- **Fix:** accept `cosynch` as an alias in `isSyncProtocolId` (or fix the
  description/doc to `co_synch`), and include a `protocols` catalogue with cost
  and `daysToAi` in `get_advanced_reproduction_status`.
- **Regression (positive):** `cosynch` is accepted (or the description matches
  the accepted id) and the status tool returns cost/interval/efficacy for all
  three ids.
- **Regression (negative):** an unknown id still returns `UNKNOWN_PRODUCT`.

### AR-02 — Medium — Timed AI never receives a sire/semen/nitrogen selection; `syncProtocolSireSelection` is inert

- **Evidence (source-verified):** `scheduleSyncProtocol` accepts no
  insemination parameters, and `labor-system.ts` calls
  `advanceReproductionNight(next, clock, seed)` without an `insemination`
  argument. `advanceReproductionNight` calls `syncProtocolConception({args:{}, tMaxC})`,
  fixing `semenSku='standard'`, `sireId=''`, tank `100`. No
  `SEMEN_FEES_CENTS` posting is made and `herd.breedingInputs` is left unset
  (so calving has no sire to resolve). The provider schema for
  `schedule_sync_protocol` includes `semen_sku` (raw fallback table) but the
  handler never reads it — a silent ignore.
- **Impact:** agent choice over semen tier/sire/nitrogen has no effect; genetics
  heredity is lost for timed-AI calves; no straw cost.
- **Fix:** add `sireId`/`semenSku`/`nitrogenTankLevelPct` to
  `schedule_sync_protocol`, persist them (e.g. on the protocol record or
  `herd.breedingInputs`), charge the appropriate `SEMEN_FEES_CENTS`, pass an
  `insemination` into `advanceReproductionNight`, and write `breedingInputs` on
  conception.
- **Regression (positive):** a premium-SKU protocol books a semen fee, raises
  the conception chance, and records `breedingInputs.sireId`.
- **Regression (negative):** a bargain SKU lowers chance; a zero tank level
  lowers chance; omitting the field keeps the generous `standard` default only
  when explicitly documented.

### AR-05 — Medium — Readiness, protocol outcome and the eligible herd set are under-observed

- **Evidence (source-verified):** `get_advanced_reproduction_status` filters to
  `herd.advancedReproduction !== undefined`, so an eligible herd is invisible
  before its first record. `scheduleSyncProtocol` and `transferEmbryo` return
  `BREEDING_NOT_READY` with no reason (age vs condition vs open). Failed
  protocols produce no alert/notice, and `advancedReproductionAlerts` only
  emits for incomplete records and omits the AI date.
- **Impact:** material agent friction; the agent cannot tell whether a herd is
  eligible or why a call failed, and must poll after a failed conception.
- **Fix:** return a readiness block for all breedable herds (species, age,
  condition, open, readiness reason, enabling tool) in status; include
  `{condition, ageDays, required}` on `BREEDING_NOT_READY`;
  add a completion notice/alert with `succeeded` and a retry enabling tool.
- **Regression (positive):** status lists a fresh herd as ready with a next
  action; a too-thin herd refuses with the failing condition named; a failed
  protocol raises a recovery alert.
- **Regression (negative):** an already-bred herd is reported not open and a
  ready herd does not raise a failure alert.

### AR-06 — Low — Calving forecast rows associate by species, not herd

- **Evidence (source-verified):** `transferEmbryo` writes a scheduled
  `parturition` row with `productId: recipient.speciesId`, not the herd id. The
  purge (`engine/livestock.ts:783`) and calving alert
  (`engine/observe-alerts.ts:2234`) resolve a single herd via
  `livestock.find(c => c.speciesId === item.productId)`.
- **Impact:** with more than one herd of a species, a forecast row can be
  cleared while the recipient is still bred, or retained after it calved.
- **Fix:** store `sourceHerdId` on `parturition` forecast rows (the schema
  already has it) and match on it in the purge and alert paths.
- **Regression (positive):** two cow herds — one bred, one open — keep/drop the
  correct forecast row; the alert names the recipient.
- **Regression (negative):** one herd still behaves as before.

### AR-07 — Low — Reproduction provider schemas have no required args and admit unrelated keys

- **Evidence (source-verified):** `REQUIRED_TOOL_ARGS` does not name
  `schedule_sync_protocol` or `transfer_embryo`; `TOOL_ARG_KEYS_BY_NAME`
  inherits the broad raw migration table, so `transfer_embryo` admits
  `protocol_id` and `schedule_sync_protocol` admits `semen_sku`, plus unrelated
  `animal_id`/`colony_id`/etc. Empty calls return domain codes
  (`UNKNOWN_PRODUCT`/`UNKNOWN_HERD`) instead of named required-argument
  validation.
- **Fix:** narrow the provider surface to the handler keys per tool and add
  required alternatives in `REQUIRED_TOOL_ARGS`
  (`schedule_sync_protocol`: `herdId` + `protocolId`; `transfer_embryo`:
  `donorHerdId` + `recipientHerdId`); remove `semen_sku` from the schema until
  AR-02 is wired.
- **Regression (positive):** an empty call returns `VALIDATION_ERROR` naming
  the missing paths; a valid alias call passes.
- **Regression (negative):** a key on the wrong tool (e.g. `protocol_id` on
  `transfer_embryo`) is rejected.

### AR-08 — Low — `schedule_sync_protocol` description says "Timed AI resolves on the next Night"

- **Evidence (source-verified):** the description in
  `tools/registry/advanced-reproduction.ts` contradicts the published
  `daysToAi` (7/10/14). The resolver compares the recorded AI ordinal, so it
  does not resolve on the next Night.
- **Fix:** describe the actual 7/10/14-day resolution.
- **Regression (positive):** the schema description names the published
  intervals; (negative) a doc assertion that the description mentions "next
  Night" fails.

### AR-09 — Medium — Embryo transfer is uneconomical within 365 days (and timed AI is for sheep)

- **Evidence (source-verified arithmetic):** `EMBRYO_TRANSFER_COST_CENTS`
  250,000 vs a newborn head valued at ≈111,840 c (cow) / ≈25,408 c (sheep) at
  the default cull quote, success 0.5 → ≈−194,080 c / ≈−237,296 c expected NAV
  per transfer in one year. Sheep sync at 26,000 c is ≈−7,859 c expected per
  attempt. Cow timed AI at `presynch` is ≈+53,854 c.
- **Impact:** the persona cannot profit from the advertised embryo-transfer
  edge within a season; sheep herds cannot profit from timed AI.
- **Fix (calibration decision):** reprice `EMBRYO_TRANSFER_COST_CENTS` relative
  to head value, value donor-genetics pedigree in NAV, or make embryotransfer
  a per-scenario ruleset knob; calibrate protocol fees by species.
- **Regression (positive):** with the chosen calibration, one successful ET (and
  one sheep protocol) yields a positive expected NAV delta on a fixed seed.
- **Regression (negative):** a failed ET still costs the published fee and the
  negative case is reported, not hidden.

## Resolved or not reproducible (do not re-report as open)

- **AR-01/AR-02 alias defects (`protocolId`, `donorHerdId`, `recipientHerdId`)
  — not reproducible:** provider key tables (`REPRODUCTION_ID_ARG_KEYS`,
  `TOOL_ARG_ALIASES`, fallback JSON) admit them.
- **Protocol id/year rollover — fixed:** `scheduleSyncProtocol` computes
  `aiYearIndex`/`aiDay` from `aiOrdinal`.
- **Unique transfer id — fixed:** `ET-<year>-<day>-<recipient>-<global+1>`.
- **ET forecast dueDay "clamped to day 365" — not reproducible:** current code
  derives `dueYearOffset`, 1-based `dueDay` and `dueYearIndex`.
- **8-protocol lifetime cap — fixed:** completed protocols are pruned before
  append.
- **ET recipient age/condition check — fixed:** `transferEmbryo` calls
  `isBreedingReady(recipient)`.

## Other non-findings

- Cold `schedule_sync_protocol` on the standard opening: no breedable herd at
  opening (layer only); the agent must `buy_livestock`, which is reachable
  (opening cash 10,000,000 c). Recorded as friction, not a defect.
- `get_herd_status` does not print `daysSinceBirth`; bought animals lack it and
  `isBreedingReady` defaults to the minimum age, so this is lenient rather than
  blocking.


## Implementation status

Re-verified 2026-12-30 against current `src/farmbench` after remediation. Every
originally open finding is now implemented and covered by an executable
regression; there are no Blocked items. Evidence class: `runtime-probed`
(targeted `bun test` runs) plus `source-verified` for the inspected seams.

| Finding | Severity | Status | Files / symbols changed | Regression evidence |
|---|---|---|---|---|
| AR-01 | Medium | Implemented and verified | `engine/advanced-reproduction.ts` (`SYNC_PROTOCOL_ALIASES`, `normalizeSyncProtocolId`, `isSyncProtocolId`, `syncProtocolCatalogue`, `syncProtocolCostCents`); `tools/registry/advanced-reproduction.ts` (`get_advanced_reproduction_status` catalogue/eligibleSpecies) | `cosynch alias is accepted and the status tool publishes the protocol catalogue`; unknown id still `UNKNOWN_PRODUCT` (`reproduction tools are reachable through the dispatcher`) |
| AR-02 | Medium | Implemented and verified | `engine/advanced-reproduction.ts` (`scheduleSyncProtocol` insemination persistence + `SEMEN_FEES_CENTS`, `advanceReproductionNight` applies persisted insemination and writes `breedingInputs`); `engine/state/herd-state.ts` (`SyncProtocolRecord` optional insemination fields); `tools/registry/advanced-reproduction.ts` (input schema + handler read); `tools/registry-types.ts` (aliases); `lat.md/livestock.md` | `timed AI persists and applies sire, semen SKU and nitrogen selection`; premium > standard > bargain conception and 0% tank penalty asserted |
| AR-03 | High | Implemented and verified | `engine/livestock-tick.ts` (`donorGenetics` capture, detail forwarding, herd-mode `writeHerdCalvingGenetics`, stamp deletion); `engine/livestock-detail-tick.ts` (`HerdDetailTickInput.donorGenetics`, `calveAnimals` `damEpds`, donor `damId`/EPDs/inbreeding override); `engine/livestock-breeding.ts` and `engine/advanced-reproduction.ts` (`embryoDonorGenetics` clearing) | `embryo-transfer donor genetics reach the live detail birth path` asserts `damId = donorHerdId`, donor EPDs and `inbreedingCoefficient`; also asserts the stamp clears at gestation |
| AR-04 | Medium | Implemented and verified | `engine/advanced-reproduction.ts` (`transferEmbryo` donor readiness gate, donor-side record, per-herd `prunedTransfers`, monotonic transfer id); `engine/state/invariants-extra.ts` (transfer cap, id uniqueness, shape/insemination validation) | `embryo transfers prune capped history, record the donor and gate donor readiness` (9th transfer succeeds, donor list capped at 8, thin donor refused, invariant sweep rejects over-cap/duplicate ids) |
| AR-05 | Medium | Implemented and verified | `engine/advanced-reproduction.ts` (`reproductionReadiness`, `notReadyResult`, `advancedReproductionAlerts` failed-conception recovery + AI date); `tools/registry/advanced-reproduction.ts` (status readiness for all breedable herds) | `status lists breedable herd readiness and failed protocols raise recoverable alerts`; `scheduling respects the same readiness floor` asserts side-specific refusal data |
| AR-06 | Low | Implemented and verified | `engine/advanced-reproduction.ts` (parturition row `sourceHerdId`); `engine/livestock.ts` (purge matches `sourceHerdId`); `engine/observe-alerts.ts` (alert names recipient); `tools/registry/foundation.ts` and `engine/observe-views.ts` (`calvingDue` matches `sourceHerdId`) | `ET forecast rows carry the recipient herd id and calving alerts name it` |
| AR-07 | Low | Implemented and verified | `tools/registry/advanced-reproduction.ts` (explicit narrow `inputSchema` per tool); `tools/registry.ts` (`REQUIRED_TOOL_ARGS` for both tools); `tools/input-schema-fallbacks.ts` (narrow `TOOL_ARG_KEYS_BY_NAME`); `tools/registry-types.ts` (alias normalization) | `tests/reproduction-schema.test.ts` (closed schemas, required ids, unrelated keys rejected); `reproduction schemas require identifiers and reject unrelated keys`; `tests/unit/w3-schema.test.ts` |
| AR-08 | Low | Implemented and verified | `tools/registry/advanced-reproduction.ts` (description names 7/10/14-day resolution, not next Night) | `protocol description publishes 7/10/14-day resolution instead of next-Night` |
| AR-09 | Medium | Implemented and verified | `engine/advanced-reproduction.ts` (`eweCostCents` species calibration, `EMBRYO_TRANSFER_COST_CENTS` 30000 + `EMBRYO_TRANSFER_COST_CENTS_BY_SPECIES` cow 30000/ewe 6000, `embryoTransferCostCents`); `lat.md/livestock-systems.md` | `published fees make one cow or ewe ET and sheep timed AI expectancy positive` (uses default cull head value and standard conception floor) |

### Intentional behaviour changes

- `schedule_sync_protocol` now charges the species-calibrated protocol fee plus
  the semen tier fee (`SEMEN_FEES_CENTS`), defaulting to the `standard` tier when
  `semenSku` is omitted; the returned `data.costCents` is the total.
- Timed-AI conception now uses the persisted insemination selection and writes
  `breedingInputs`; leaving the selection unset still yields the historical
  `standard`/full-tank chance.
- Embryo-transfer fees are now 30,000 c (cattle) and 6,000 c (sheep) instead of
  the structurally loss-making 250,000 c; the successful calf is valued through
  the existing head × cull-quote NAV path.
- `transfer_embryo` records the same transfer on both the donor and recipient
  histories and prunes each herd's list to the 8-record cap.
- `get_advanced_reproduction_status` now returns every breedable herd (and any
  herd with history) with a `readiness` block, plus a top-level `protocols`
  catalogue and `eligibleSpecies`; the response also keeps `pending`.
- Calving clears the `embryoDonorGenetics` stamp by deleting the property rather
  than writing an explicit `undefined`, which also removes a latent canonical
  serialization failure on natural and assisted calving.
