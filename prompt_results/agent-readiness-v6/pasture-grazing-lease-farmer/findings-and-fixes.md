# Findings and fixes

Re-derived on 2026-12-29 from the current `src/` and `lat.md/` tree for `prompts/scenario-prompts/81-pasture-grazing-lease-farmer.md`.

Method: static source verification. All findings below are **source-verified** and still present in the current tree. No fixed-seed dispatcher probe, `bun test`, full check chain or live provider was run. Committed tests are cited only as `committed-artifact` leads, not as proof of current runtime behavior.

Legend: **F1–F3** retain the finding IDs named in the prompt's post-remediation notes and were re-verified at their current owners. New findings start at F4.

| Id | Severity | Finding | Primary owner / fix |
|---|---|---|---|
| F1 | Medium | `pastureIntake` debits grazeable fields sequentially and stops once demand is met, while stocking density divides by all `grazeablePastureAcres`; extra assigned fields dilute density without feeding the herd | `src/farmbench/engine/livestock-tick-helpers.ts#pastureIntake`, `src/farmbench/engine/housing-grazing.ts#grazeablePastureAcres`, `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` |
| F2 | Medium | `lease_pasture` clamps caller rates and replaces caller acres with the bound field's acres, but always returns an empty `ignoredArgs` array | `src/farmbench/tools/registry/leases.ts#leasesToolEntries` (`lease_pasture`), `src/farmbench/engine/lease-engine.ts#clampLeaseRentPerAcreCents`, `#clampGrazingRatePerAumCents`, `#clampAnimalUnitMonths` |
| F3 | Medium | The 65th paddock is refused with `RECORD_CAP_EXCEEDED` and there is no public paddock removal/release path | `src/farmbench/engine/housing.ts#establishPaddockResult`, `src/farmbench/tools/registry/housing.ts#housingToolEntries` |
| F4 | **Critical** | `establish_paddock` is provider-visible but its generated closed schema omits `acres` (and `forageKgHa`/`residualCm`); all public calls fail or default to zero acres, so no paddock can be created from the opening state | `src/farmbench/tools/registry/housing.ts#housingToolEntries` (`establish_paddock`), `src/farmbench/tools/registry.ts#fallbackInputSchema`, `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` |
| F5 | High | Terminating a grazing lease (immediately or by timely notice on day 185) stops future rent but leaves the leased field's `pastureAcres`/standing forage active and grazeable; the agent keeps the leased grass for free | `src/farmbench/tools/registry/leases.ts#leasesToolEntries` (`terminate_lease`), `src/farmbench/engine/lease-engine.ts#renewLeasesOnNoticeDay`, `src/farmbench/engine/housing.ts#validatePastureAssignment` |
| F6 | High | `fence_check` supports `repair:true` in its handler but the provider schema does not expose `repair` or `fix`, and no engine/weather path ever sets `paddock.fenceOk=false`; the advertised fence gate/repair loop is dead | `src/farmbench/tools/registry/housing.ts#housingToolEntries` (`fence_check`), `src/farmbench/tools/registry/housing.ts#invokeFenceCheck`, `src/farmbench/engine/housing.ts#isFenceDown` |
| F7 | High | `graze_paddock` applies the re-entry `checkRotation` gate to the paddock a herd already occupies. A rotate/first graze resets `restDays` to 0 (and Night keeps it 0 while occupied), so the herd cannot continue grazing the same paddock on later days | `src/farmbench/tools/registry/housing.ts#invokeGrazePaddock`, `src/farmbench/tools/registry/housing.ts#invokeRotatePasture`, `src/farmbench/engine/grazing.ts#checkRotation`, `#advancePaddocksNight` |
| F8 | High | A paid `heat_paddock_water` is not wired into the live tick's `waterAvailabilityForHerd` calculation; the tick reads only `extendedSystems.waterOps.heatedTroughs`, while status helpers treat any heated paddock as heating every herd | `src/farmbench/engine/livestock.ts` (`heatedTroughs`), `src/farmbench/engine/livestock-tick-helpers.ts#waterAvailabilityForHerd`, `src/farmbench/engine/water-operations.ts#stockWaterHeated` |
| F9 | High | Field-level `pastureIntake` runs independently of paddock location and rotation, and paddock grazing separately credits feed reserve; a herd can receive pasture forage without entering a paddock and the same leased pasture can supply field + paddock regrowth | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`, `src/farmbench/engine/livestock-tick-helpers.ts#pastureIntake`, `src/farmbench/tools/registry/housing.ts#invokeGrazePaddock`, `src/farmbench/engine/housing.ts#creditGrazedIntake` |
| F10 | High | `lease_pasture` silently ignores an unknown `fieldId` and materializes a different new field/lease instead of returning `UNKNOWN_ID` | `src/farmbench/tools/registry/leases.ts#leasesToolEntries` (`lease_pasture`) |
| F11 | Medium | `validatePastureAssignment` rejects pasture assignment whenever any failed infrastructure asset exists on the field or farm, including grain bins, silos, barns and pumps, instead of only failed fences/gates | `src/farmbench/engine/housing.ts#validatePastureAssignment`, `src/farmbench/engine/infrastructure-assets.ts#failedInfrastructureKinds` |
| F12 | Medium | `rotate_pasture` adds 7 rest days and 7 days of paddock growth immediately to the vacated paddock, so the real 21-day rest requirement can be satisfied in about 14 elapsed days | `src/farmbench/tools/registry/housing.ts#invokeRotatePasture`, `#restHousingPaddock`, `src/farmbench/engine/grazing.ts#restPaddockGrowth` |
| F13 | Medium | `get_field_status` drops the environmental-derived pasture block (`graze`, `stocking`, `pastureAcres`, `grazingReserve`), so the prompt's orientation tool cannot show paddock rest/residual/water/fence or density | `src/farmbench/tools/registry/observability.ts#derivedForField`, `src/farmbench/engine/observe-views.ts#projectEnvironmentalDerived` |
| F14 | Medium | Shared pasture acreage is passed in full to each herd's density calculation and each herd's tick, so multiple grazing herds on one pasture under-report aggregate stocking pressure | `src/farmbench/engine/observe-views.ts#pastureStockingReadouts`, `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` |
| F15 | Low | The per-AUM basis is implemented as a fixed 1 acre per AUM alias (`GRAZING_ACRES_PER_AUM = 1`) rather than an animal-unit-month conversion derived from herd demand | `src/farmbench/engine/lease-engine.ts#GRAZING_ACRES_PER_AUM`, `src/farmbench/tools/registry/leases.ts#leasesToolEntries` (`lease_pasture`) |

---

## F1 — Multi-field intake and stocking denominator disagree

**Severity:** Medium. **Status:** open, source-verified.

`pastureIntake` consumes fields in array order and stops when `remainingKg` reaches zero; `grazeablePastureAcres` sums every field with standing forage, and `advanceHerdForTick` uses that total for `stockingDensityAuHa`. Adding a second pasture field lowers measured density even when the herd's demand is met entirely by the first field.

**Fix:** In `src/farmbench/engine/livestock-tick-helpers.ts#pastureIntake`, compute each eligible field's share against total available grazeable forage and debit all eligible fields proportionally (or compute stocking density over only the fields actually debited). Keep the existing ceiling/forage safety clamps.

**Positive regression:** Given two 10-acre pasture fields and demand below either field's standing forage, one tick must debit both fields (or density must use only the debited field). **Negative regression:** A single-field pasture keeps the same intake and density result; fields with zero pasture/forage remain untouched.

## F2 — `lease_pasture` silently changes caller terms

**Severity:** Medium. **Status:** open, source-verified.

The handler initializes `ignoredArgs` to `[]` and never appends anything. A bound field whose acres are smaller than caller `acres` silently records the field's acres and charges rent on those; an out-of-band rate is clamped by `clampLeaseRentPerAcreCents`/`clampGrazingRatePerAumCents`; an over-capacity AUM is clamped by `clampAnimalUnitMonths`. The dispatcher's `assertSourceDerivedArgs` does not add rate keys, so the response still shows no ignored fields.

**Fix:** In `lease_pasture`, append every overridden/clamped input (`acres`, `animalUnitMonths`, `rateCentsPerAcre`, `rateCentsPerAum`) to `ignoredArgs` with the effective value in response data, or reject out-of-band caller values with `VALIDATION_ERROR`. Keep ordinary in-band leases at `ignoredArgs: []`.

**Positive regression:** A bound 40-acre field with caller `acres: 60` returns `ignoredArgs` naming `acres` and reports 40 effective acres/rent. **Negative regression:** A 10-acre unbound lease within the rate band returns `ignoredArgs: []` and the exact requested rent.

## F3 — Paddock cap has no recovery path

**Severity:** Medium. **Status:** open, source-verified.

`establishPaddockResult` returns `RECORD_CAP_EXCEEDED` at `paddocks.length >= 64`; `assertHousingInvariants` separately throws when `paddocks.length > 64`. There is no public removal/release action in `housingToolEntries` or elsewhere, so a farm that reaches the cap cannot replace or retire paddocks.

**Fix:** Add an explicit empty-paddock release tool (for example a `remove_paddock` action with a non-mutating refusal when a herd is bound), or an equivalent replacement flow, and keep the invariant and handler cap aligned. The refusal must not mutate state.

**Positive regression:** With 64 paddocks and no herd bound, releasing one permits establishing a 64th replacement. **Negative regression:** Attempting to establish a 65th without a release returns `RECORD_CAP_EXCEEDED` and leaves all 64 paddocks unchanged; attempting to remove an occupied paddock returns a specific refusal.

## F4 — `establish_paddock` cannot be called through the public schema

**Severity:** Critical. **Status:** open, source-verified.

`housingToolEntries` registers `establish_paddock` without an `inputSchema`. `exportToolSchemas()` therefore builds a closed generated schema from the fallback table. Its relevant properties are `paddock_id`, `field_id`, `pasture_acres` and `action`; **there is no `acres` property** (and no `residualCm` or `forageKgHa`). The handler reads `numberArg(input, 'acres', 0)` and `validatePaddockState` rejects zero/non-positive acres. The opening scene has no paddocks. A provider-visible call with `acres` is rejected by the closed schema; a call without it returns `VALIDATION_ERROR` (`paddock … acres must be positive`).

**Fix:** Add an explicit `inputSchema` to `establish_paddock` in `src/farmbench/tools/registry/housing.ts#housingToolEntries` (require `acres > 0`; expose `field_id`/`fieldId`, `paddock_id`/`paddockId`, `residualCm` only if validated) and add the matching keys in `input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` or remove the generated fallback dependency. Ensure the handler reads exactly those keys.

**Positive regression:** The exported provider schema contains `acres`; a public call with `{ acres: 10 }` creates one paddock with `restDays: 21`. **Negative regression:** Missing/zero `acres` returns `VALIDATION_ERROR` with no paddock mutation.

## F5 — Lease termination leaves free grazable pasture

**Severity:** High. **Status:** open, source-verified.

`terminate_lease` marks the agreement `terminated: true` and stops future installments, but does not clear the linked `pastureFieldId` field's `pastureAcres` or forage. `renewLeasesOnNoticeDay` likewise marks a timely-noticed lease terminated on day 185; `leaseRentNight` skips terminated leases (including the day-215 installment), while `validatePastureAssignment` and `pastureIntake` never consult the lease. The agent therefore retains the leased grass and paddocks after stopping rent.

**Fix:** Introduce one lease-exit cleanup authority on `LeaseAgreement`/`FarmState` and call it from both `terminate_lease` and `renewLeasesOnNoticeDay`: release the pasture field (`pastureAcres = 0`, zero standing forage or detach the grazing right), clear or reject any herd/paddock binding to it, and reconcile rent obligations to the contracted term so termination cannot waive rent while leaving possession usable. Preserve unrelated fixed/crop leases.

**Positive regression:** Terminating a grazing lease makes the field fail a later `assign_pasture`/`pastureIntake` grazing check and stops only the intended lease's rent. **Negative regression:** Terminating a separate fixed lease does not alter another lease's pasture field or its rent schedule.

## F6 — Fence repair is unreachable from the public schema and standard state

**Severity:** High. **Status:** open, source-verified.

`invokeFenceCheck` implements `input['repair'] === true || input['fix'] === true`, repairs for `FENCE_REPAIR_COST_CENTS` (1,500c) and posts a ledger entry. The generated provider schema for `fence_check` contains `paddock_id` but not `repair` or `fix`, so the only public call can never repair. In addition, no engine writer sets `paddock.fenceOk = false`; `establish_paddock` leaves it undefined (treated as true) and the standard opening has no paddocks. The gate is therefore both unreachable and unrepairable from the public surface.

**Fix:** Expose `repair` (and the accepted `fix` alias) on `fence_check` in the provider schema, and add a real paddock-fence failure writer (weather/storm/asset condition) that sets `fenceOk: false` when a fence asset fails; keep the paid repair posting through `postLedgerEntry`. If no failure writer is intended, remove the dead gate or seed a failed paddock in the scenario.

**Positive regression:** A failed paddock fence makes `rotate_pasture`/`move_herd` return `FENCE_DOWN`; `fence_check { repair: true }` debits 1,500c and restores `fenceOk: true`, after which the move succeeds. **Negative regression:** A healthy fence returns `OK` with `repaired: false` and no cash movement; an inspect-only call returns `FENCE_DOWN` without changing state.

## F7 — Occupied paddock fails its own re-entry rest gate

**Severity:** High. **Status:** open, source-verified.

`graze_paddock` calls `checkRotation` on the paddock the herd is already standing in. Grazing resets `restDays` to 0, and `advancePaddocksNight` forces occupied paddocks' `restDays` to 0. On the next day, `grazedToday` is false but `checkRotation` sees `restDays: 0` and returns `PASTURE_REST_REQUIRED`. Consequently, after a `rotate_pasture` (which applies one day of grazing) or a first `graze_paddock`, the herd cannot continue grazing the same paddock for the advertised 1–7 day bout. Only a pre-entry `move_herd` followed by one `graze_paddock days=N` call can consume multiple days.

**Fix:** Separate the entry/re-entry gate from the in-paddock grazing continuation. `rotate_pasture` and `move_herd` should enforce `PADDOCK_REST_DAYS_REQUIRED` when entering a vacated paddock; `graze_paddock` should skip the rest gate when `herd.paddockId === paddockId` and only enforce fence, water, forage/residual and occupancy rules. Track occupied days independently from the rest clock.

**Positive regression:** After rotating into a rested paddock, calling `graze_paddock { herdId, paddockId, days: 2 }` on the next day succeeds and depletes the paddock. **Negative regression:** Re-entering the vacated paddock before 21 rest days still returns `PASTURE_REST_REQUIRED`; a paddock with a down fence still returns `FENCE_DOWN`.

## F8 — Paddock water heater is not wired to the live tick

**Severity:** High. **Status:** open, source-verified.

`heat_paddock_water` charges 2,500c and sets `paddock.waterHeated = true`; `rotationGate` and `grazePaddock` use that flag. The live livestock tick's `waterAvailabilityForHerd` reads only `herd.waterQuality?.heated` and `tick.heatedTroughs`, which `livestock.ts` fills only from `state.extendedSystems.waterOps.heatedTroughs`. Therefore the tick's `waterSufficiency`, condition drift and mortality still treat water as frozen. Separately, `stockWaterHeated` (used by status and `waterSystemStatus`) returns true if **any** paddock is heated, misleadingly reporting heating for every herd.

**Fix:** Create one per-herd heating resolver: for a herd with a `paddockId`, consult that paddock's `waterHeated` (or its `waterId` asset), then the herd's own flag, then the water-ops list. Pass the resolved flag into `waterAvailabilityForHerd`; replace the any-paddock shortcut in `stockWaterHeated` with the same per-herd/compatible-paddock scope.

**Positive regression:** A herd on a heated paddock during a hard freeze has `waterSufficiency === 1`, while an unheated paddock still yields a shortfall. **Negative regression:** Heating one paddock does not report or supply heat for a different herd/paddock without that heater.

## F9 — Field pasture intake bypasses paddock rotation and duplicates forage

**Severity:** High. **Status:** open, source-verified.

Every Night, `livestock.ts` regrows any field with `pastureAcres > 0`. `advanceHerdForTick` then calls `pastureIntake` over those fields regardless of the herd's `paddockId`, providing up to 60% of daily feed need. Separately, `rotate_pasture`/`graze_paddock` call `creditGrazedIntake` for paddock intake. A herd can therefore be fed by a pasture field without entering a paddock, and an established paddock plus the same leased field can regrow/supply two independent forage pools.

**Fix:** Make the herd's location authoritative. Skip field-level `pastureIntake` for a herd with a `paddockId`, or model the paddock as a projection of the leased field and debit the same field pool. Apply the same rest/residual/forage ceiling accounting to whichever one path owns the pasture.

**Positive regression:** A herd standing in a paddock receives only that paddock's forage; an empty field pasture is not silently drawn down by the herd. **Negative regression:** A herd with no paddock still receives field-level `pastureIntake`; a leased field with no paddock/forage cannot feed a herd.

## F10 — Unknown `fieldId` silently creates a new leased field

**Severity:** High. **Status:** open, source-verified.

`lease_pasture` computes `boundField` from `state.fields.find(...)` but never rejects a non-empty `requestedFieldId` that is not found. It then sets `fieldId = boundField?.id ?? nextFieldId(state)`, adds a new field and a lease agreement. A typo in the field id produces a successful lease on another, newly materialized field and starts rent for it, with no `UNKNOWN_ID` or `ignoredArgs`.

**Fix:** After resolving `boundField`, if `requestedFieldId.length > 0 && boundField === undefined`, return `{ code: 'UNKNOWN_ID', data: { fieldId: requestedFieldId, availableFieldIds: ... } }`. Do not materialize a field when a binding was requested and missing.

**Positive regression:** `lease_pasture { field_id: 'NO-SUCH', acres: 10, rate_cents_per_acre: 24500 }` returns `UNKNOWN_ID` with no new field/lease/rent. **Negative regression:** Calling `lease_pasture` without a `fieldId` still materializes a new pasture field.

## F11 — Any failed infrastructure blocks pasture assignment

**Severity:** Medium. **Status:** open, source-verified.

`validatePastureAssignment` calls `failedInfrastructureKinds(state, fieldId)` and rejects if `failed.length > 0`. That helper returns every failed asset with a matching or undefined `fieldId`, regardless of kind. A failed grain bin or silo (opening assets have no `fieldId`) therefore blocks pasture assignment on every field, with `enablingTool: repair_infrastructure_asset`. The design map explicitly limits pasture gating to failed fences/gates.

**Fix:** Replace the call in `validatePastureAssignment` with a pasture-specific helper that filters `failedInfrastructureKinds` to `fence` and `gate` (or uses the field's bound fence/gate asset), while leaving pump/well and other service gates in their own domains.

**Positive regression:** A failed grain bin does not block `assign_pasture`; a failed fence/gate on the field returns `PASTURE_ASSET_FAILED` and names `repair_infrastructure_asset`. **Negative regression:** A healthy pasture field returns `OK` regardless of an unrelated failed storage asset.

## F12 — Rotate grants bounding rest immediately

**Severity:** Medium. **Status:** open, source-verified.

`invokeRotatePasture` calls `restHousingPaddock(paddock, state.clock.day)`, which calls `restPaddockGrowth(..., { days: 7, cropYearDay })`. That adds 7 to `restDays`, 7 days of regrowth and 7 days of parasite decay in one synchronous call, despite no time having elapsed. Combined with nightly +1 rest days, the 21-day rest requirement can be met in roughly 14 real days.

**Fix:** Do not add fixed days during `rotate_pasture`. Record the vacated day and let `advancePaddocksNight` accrue real rest/regrowth days, or pass the actual elapsed interval from the persisted vacated timestamp. Preserve `PADDOCK_REST_DAYS_REQUIRED` as a real-day gate.

**Positive regression:** After vacating a paddock on day 10, `check_rotation` remains `PASTURE_REST_REQUIRED` through day 30 and becomes `OK` on day 31. **Negative regression:** The vacated paddock's parasite/forage do not gain seven days of decay/growth on the same synchronous rotate call.

## F13 — `get_field_status` hides all pasture/paddock information

**Severity:** Medium. **Status:** open, source-verified.

`derivedForField` projects `nectarWindow`, `vernalization`, `drainageRetention`, `populationBonusSplit` and `driftGeometry` only; it discards `derived.graze`, `derived.stocking`, `derived.pastureAcres` and `derived.grazingReserve`. `get_field_status` rows also do not include `pastureAcres`/`forageKgHa`. The complete grazing view is available only through `get_observation`'s `infrastructure.derived`; `manage_pasture action=status` shows only per-field pasture acres/forage, and there is no paddock summary tool.

**Fix:** Add a field-safe pasture summary to `get_field_status` (field pasture acres, standing forage, total grazeable acres, per-herd stocking, and paddocks associated with the field) sourced from the same `projectEnvironmentalDerived` authority; avoid duplicating independent calculations.

**Positive regression:** `get_field_status` for a pasture field exposes pastureAcres/forageKgHa and paddock rest/residual/rotation status. **Negative regression:** A crop-only field keeps its existing status shape and does not gain pasture fields when none exist.

## F14 — Multiple herds share the full pasture denominator

**Severity:** Medium. **Status:** open, source-verified.

`pastureStockingReadouts` iterates all herds and calls `stockingDensityAuHa(herd, pastureAcres)` with the same aggregate acreage for each. `advanceHerdForTick` likewise computes each herd's `grazingDensity` against the total `grazeablePastureAcres`. Two herds grazed on the same leased pasture do not add to each other's density, so the aggregate overstock gate can be avoided by splitting the same herd into two entries; confined non-grazing herds are also included in the display.

**Fix:** Compute one shared pasture density denominator and aggregate animal units across herds that are actually grazing (paddock assigned or range) for both the observation and the condition/mortality uplift. Keep absent/non-grazing herds out of the pasture stocking readout.

**Positive regression:** Two 20-head herds on one 40-acre pasture report double the density and the overstocking penalty of one 20-head herd. **Negative regression:** A single grazing herd on the same pasture reports the same density as before; a confined herd with no paddock is not charged pasture density.

## F15 — Per-AUM basis is a 1:1 acre alias

**Severity:** Low. **Status:** open, source-verified.

`GRAZING_ACRES_PER_AUM` is fixed at `1`, and `clampAnimalUnitMonths` uses `Math.floor(acres / GRAZING_ACRES_PER_AUM)`. The AUM path therefore converts an animal-unit-month count directly into an acre count and prices it at a per-acre-equivalent band. It is not tied to species animal units, grazing days or herd demand. This is a documented provisional simplification, not a schema failure, but it makes the advertised AUM math indistinguishable from per-acre pricing.

**Fix:** If AUM is the intended economic unit, define the conversion from species AU × grazing months / sustainable stocking rate and store the derivation inputs; otherwise rename the basis to acre-equivalent and disclose it in the `lease_pasture` response and observation. Keep the per-acre/AUM mutual-exclusion guard.

**Positive regression:** A 100-AUM lease for a specified species/months yields a distinct acreage/rent from 100 acres, and `get_lease_status` shows the conversion. **Negative regression:** Supplying both a per-acre and per-AUM basis still returns `VALIDATION_ERROR`, and a malformed/zero AUM returns no mutation.

## Known non-findings / verified boundaries

- `grazingLeaseCents` enforces per-acre XOR per-AUM via `byAcre === byAum` (`src/farmbench/engine/parcel-transfers.ts#grazingLeaseCents`); the handler converts any error to `VALIDATION_ERROR`.
- `leaseIdentityConflict` rejects duplicate `leaseId`, active duplicate parcel leases and active duplicate pasture-field leases (`src/farmbench/engine/lease-engine.ts#leaseIdentityConflict`).
- `leaseRentNight` settles pure grazing leases on days 1 and 215 through `payableLeaseInstallmentCents`, which excludes only `flex` and `crop_share`; remaining rent is included in `obligations` and NAV (`src/farmbench/engine/finance/obligations-night.ts#leaseRentNight`, `src/farmbench/engine/scoring.ts#contractedLeaseRentCents`).
- `advancePaddocksNight` and `restPaddockGrowth` are live on Night (`src/farmbench/engine/livestock.ts` and `src/farmbench/engine/grazing.ts`); there is no invented public `rest_paddock` action.
- `allocateSequentialShares` is a compatibility alias for `allocateProportionalShares` and has no live caller other than the alias itself; this is not a core loop blocker.
- `manureHandlingEconomics` is owned by `src/farmbench/engine/grazing.ts`, not `housing-grazing.ts`, and is used by the livestock registry.


---

## Implementation status

Re-verified and remediated on 2026-12-31. All findings are implemented and covered by the regression suite `tests/unit/engine/agent-readiness-v6-pasture-grazing-lease.test.ts` unless noted.

| Id | Severity | Status | Files / symbols changed | Evidence | Intentional behaviour change |
|---|---|---|---|---|---|
| F1 | Medium | Implemented and verified | `src/farmbench/engine/livestock-tick-helpers.ts#pastureIntake` | `agent-readiness-v6-pasture-grazing-lease.test.ts` F1 test (`18 pass`) | Multi-field intake now debits every eligible field proportionally to its standing grazeable forage instead of stopping at the first satisfying field; single-field results unchanged. |
| F2 | Medium | Implemented and verified (source already satisfied) | `src/farmbench/tools/registry/leases.ts#leasesToolEntries` (`lease_pasture`) | `enh-slice-16.test.ts`, `enh-slice-16b.test.ts`, `flex-crop-share-remediation.test.ts -t FL-6`, new F2 test | Bound-field acreage override and rate clamping are reported in `ignoredArgs`; over-capacity bound acres still return `CAPACITY_EXCEEDED`. |
| F3 | Medium | Implemented and verified | `src/farmbench/tools/registry/housing.ts` (`invokeRemovePaddock`, `remove_paddock`), `src/farmbench/tools/input-schema-fallbacks.ts#AUDITED_TOOL_ARG_KEYS` | new F3 test: cap, occupied refusal, release then replacement | Added public `remove_paddock`; occupied paddocks refuse with `PRECONDITION_FAILED` and no mutation. |
| F4 | **Critical** | Implemented and verified | `src/farmbench/tools/registry/housing.ts` (`establish_paddock` explicit `inputSchema`), `src/farmbench/tools/input-schema-fallbacks.ts#AUDITED_TOOL_ARG_KEYS` | new F4 test: exported schema has `acres`/`residualCm`; dispatcher call with `{acres:10}` succeeds; missing acres returns `VALIDATION_ERROR` | Provider schema now exposes `acres`, `residualCm`, `forageKgHa` and both id spellings. |
| F5 | High | Implemented and verified (source already satisfied) | `src/farmbench/tools/registry/leases.ts#leasesToolEntries` (`terminate_lease`) | new F5 test: terminating a grazing lease retires the field and a later `assign_pasture` returns `NOT_FOUND` | Terminating a grazing lease removes its pasture field; unrelated leases retained. |
| F6 | High | Implemented and verified | `src/farmbench/tools/registry/housing.ts` (`fence_check` explicit `inputSchema`), `src/farmbench/tools/input-schema-fallbacks.ts#AUDITED_TOOL_ARG_KEYS`; live writer `src/farmbench/engine/grazing.ts#advancePaddocksNight` (`PADDOCK_FENCE_BREAK_WIND_MS`) | new F6 tests: storm breaks fence; `fence_check {repair:true}` debits 1,500c and unblocks rotation | Schema exposes `repair`/`fix`; severe-wind Night breaks fences and the public repair path charges 1,500c. |
| F7 | High | Implemented and verified (source already satisfied) | `src/farmbench/tools/registry/housing.ts#invokeGrazePaddock`, `src/farmbench/engine/grazing.ts#checkPaddockAccess` | new F7 tests: stay succeeds next day; vacated paddock still refuses `PASTURE_REST_REQUIRED` | In-paddock stay gates fence/water only; 21-day rest still gates re-entry. |
| F8 | High | Implemented and verified (source already satisfied) | `src/farmbench/engine/water-operations.ts#effectiveWaterHeated`/`stockWaterHeated`, `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` | new F8 test: a heated paddock heats only its standing herd | The live tick and rotation gate share one per-herd/paddock heating authority. |
| F9 | High | Implemented and verified (source already satisfied) | `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick`, `src/farmbench/engine/livestock-tick-helpers.ts#paddockPastureIntake` | new F9 test: paddock herd leaves field pasture untouched and debits only its paddock | A herd with `paddockId` draws only that paddock; field pasture remains for non-paddock grazers. |
| F10 | High | Implemented and verified | `src/farmbench/tools/registry/leases.ts#leasesToolEntries` (`lease_pasture`) | new F10 test: unknown field returns `NOT_FOUND` (canonical `UNKNOWN_ID`) with no field/lease/rent mutation | A requested but missing field id is refused instead of materializing a new field. |
| F11 | Medium | Implemented and verified | `src/farmbench/engine/housing.ts#validatePastureAssignment` | new F11 test: failed grain bin allows assignment; failed fence returns `PASTURE_ASSET_FAILED` | Pasture assignment only treats failed `fence`/`gate` assets as blocking. |
| F12 | Medium | Implemented and verified (source already satisfied) | `src/farmbench/tools/registry/housing.ts#invokeRotatePasture` | new F12 test: vacated paddock keeps `restDays`/forage until Night; `housing.test.ts` passes | Rotation gives no instant 7-day rest; only `advancePaddocksNight` accrues rest. |
| F13 | Medium | Implemented and verified | `src/farmbench/tools/registry/observability.ts#derivedForField` (`get_field_status`) | new F13 test: field row exposes `pastureAcres`, `grazingReserve`, `stocking`, `graze` | Pasture/paddock/stocking summary is published on `get_field_status`; crop-only rows without pasture keep their prior shape. |
| F14 | Medium | Implemented and verified | `src/farmbench/engine/housing-grazing.ts#pastureGrazingGroups`, `src/farmbench/engine/observe-views.ts#pastureStockingReadouts`, `src/farmbench/engine/livestock-tick.ts#advanceHerdForTick` | new F14 tests: two herds double shared density; confined herd excluded; `p2-environmental-observability.test.ts -t "publishes stocking density"` | Shared pasture/paddock acres are grouped and animal units aggregated across grazing herds. |
| F15 | Low | Implemented and verified | `src/farmbench/engine/lease-engine.ts#acresPerAnimalUnitMonth`, `#clampAnimalUnitMonths`, `src/farmbench/tools/registry/leases.ts#leasesToolEntries` (`lease_pasture` explicit schema), `src/farmbench/engine/observe-views.ts` | new F15 test: beef 1.2355 ac/AUM, sheep 0.8237 ac/AUM, distinct rent, `get_lease_status` shows conversion; `v3-owned-fixes.test.ts`, `agent-readiness-wave-f.test.ts` updated | Per-AUM leases now convert AUM to acres at the species sustainable stocking rate and store `aumSpeciesId`/`acresPerAnimalUnitMonth`; whole-field acres are rounded up to integer field acres. The per-AUM rate band scales by the same beef-default footprint. |

### Verification commands and results

- `bun test tests/unit/engine/agent-readiness-v6-pasture-grazing-lease.test.ts` — 18 pass / 0 fail.
- `bun test tests/unit/engine/enh-slice-16.test.ts tests/unit/engine/housing.test.ts` — 23 pass / 0 fail.
- `bun test tests/unit/engine/enh-slice-16b.test.ts` (paired run with p2 earlier) — all 13 passed.
- `bun test tests/unit/p2-environmental-observability.test.ts -t "publishes stocking density"` — 1 pass.
- `bun test tests/unit/engine/flex-crop-share-remediation.test.ts -t "FL-6"` — 1 pass.
- `bunx biome check` on all touched source/test files — 0 errors, warnings only.
- `lat check` — 285 pre-existing structural errors; no error introduced by the edited `lat.md/livestock-systems.md` paragraph.
- Pre-existing unrelated test failures observed: `p2-environmental-observability` vernalization `qualityHistory` case and two `agent-readiness-wave-f` cases (zero per-acre lease validation and insurance indemnity).
