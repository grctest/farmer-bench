# 4. Yield contribution

**Stage verdict: partially functional — the pollination yield factor is live on the crop path,
but the only reachable contracts are internal and the paid booking-fee fallback is unreachable.**

`pollinationSensitivity` and `pollinationFactor` are live authorities; `rentedHivesForField`
reads contracted colonies through their field seams; the flowering tick and harvest completion
both call the same `canonicalPollinationFactor`; and rented colonies are excluded from nectar flow
(honey) and farm-wide hive counts. The no-delivery fallback (`settlementKind: 'booking'`,
`settlementCents = round(fee × colonies × 0.25)`) is correctly computed in settlement, but since
`PS-02` makes every reachable contract internal, no booking fee can be collected either.

## Evidence matrix

| Gate | Public tool / action | Schema / registration | Handler | Engine mutation | Scheduler / Night caller | Persisted state / invariants | Observation / alert | Ledger / NAV | Source symbols | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| Exposed | crop pollination readouts | `get_field_status`, `get_observation`, `get_apiary_quality` | read-only projection | none | — | reads stand quality history and apiary state | `pollinationFactor`, `pollinationDeficit`, hive need, shortfall | crop value/yield at harvest | `src/farmbench/tools/registry/observability.ts`; `src/farmbench/engine/observe-views.ts` | source-verified |
| Exposed | `manage_bees` `offers` / `accept_contract` | offer and accept schema as in section 1 | `manageApiaryContracts` | contract and seam write | — | `apiaryContracts` + `apiarySeams` drive the yield path | offer carries `requiredHives`/`acres` | none | `src/farmbench/tools/livestock/registry-apiary-contracts.ts` | source-verified |
| Reachable | bloom yield effect | no caller-supplied pollination label admitted | `canonicalPollinationFactor` → `pollinationFactor` | computes `1 + 0.15 * sensitivity * (2 * coverage * forage - 1)`, clamped to `1 ± 0.15 * sensitivity` | `agronomy` daily tick during `stage === 'flowering'` | stand `qualityHistory[].pollinationFactor` and `pollinationFactorSum` | field observation reports realized factor and deficit | biological yield accumulation multiplies by the factor | `src/farmbench/engine/bees.ts#pollinationFactor`; `#pollinationSensitivity`; `src/farmbench/engine/agronomy-field-weather.ts#canonicalPollinationFactor`; `src/farmbench/engine/agronomy.ts` | source-verified |
| Reachable | rented hive credit | — | `rentedHivesForField` + `effectiveHives` | farm-wide count excludes active rented colonies; contracted field receives their weighted service | `agronomy` flowering tick; `crop-completion-harvest`; `crop-zone-commit` | `apiarySeams[].fieldId`, contract window, colony health/population | observation's field pollination block uses the same effective count | crop yield at harvest | `src/farmbench/engine/bees.ts#effectiveHives`; `#rentedHivesForField`; `src/farmbench/engine/crop-completion-harvest.ts#harvestPollinationValueFactor` | source-verified |
| Effective | no honey while rented | — | `createApiarySystem` nectar-flow gate | `nectarFlow: 0` when the colony id is in `rentedColonyIds` | Night apiary system | colony `honeyKg` does not accrue on rented ticks | observation shows the contract and honey state | harvested honey excluded from capacity for reserved colonies | `src/farmbench/engine/bees.ts#createApiarySystem`; `src/farmbench/engine/apiary-harvest-capacity.ts` | source-verified |
| Effective | rented colonies stop on-farm credit | — | `effectiveHives(state.apiary, rentedColonyIds)` | rented colonies excluded from the farm-wide count for other fields | `agronomy` | no state mutation; derived per tick | field shortfall readouts reflect it | no direct ledger | `src/farmbench/engine/agronomy.ts` (`onFarmHiveCount`) | source-verified |
| Executed | no-delivery booking-fee share | — | Night contract settlement | `settlementKind = fulfilledColonies > 0 ? 'delivery' : 'booking'`; delivery is floored at booking | `createApiarySystem` at `endDay` night | `assertApiaryContracts` recomputes `bookingSettlement = round(fee × colonyIds × 0.25)` | `settlementNote` names booking-only; `deliveryBasis` gives the reason | non-internal: 25% deposit posted at acceptance; net night payment zero; internal: zero | `src/farmbench/engine/bees.ts` settlement; `src/farmbench/engine/apiary-booking-fee.ts#POLLINATION_BOOKING_FEE_SHARE` | source-verified |
| Observable & recoverable | aliveness / risks | `get_apiary_quality`, `get_observation` | observation alerts | reads persisted colonies and contracts | ticks | `deriveWinterRisk`, `splitGate`, contract countdown | alerts name `manage_bees`; contract settlement notice | none | `src/farmbench/engine/bees.ts#deriveWinterRisk`; `src/farmbench/engine/apiary-quality.ts#apiaryObservationProjection` | source-verified |
| Settled & durable | harvest / NAV | `harvest_field` | crop completion | yield value multiplied by the canonical pollination factor; apiary value included in NAV | Night harvest | `qualityHistory` + harvest yield; `scoreFarmRun` includes `apiary` bucket | harvest readout and field observation | apiary asset value in NAV; crop revenue at sale | `src/farmbench/engine/crop-completion-harvest.ts`; `src/farmbench/engine/scoring.ts` (`apiary` bucket) | source-verified |
| Repeatable | multi-year | — | fresh offers after year rollover | contracts removed from farm-wide exclusion after settlement | Night | invariant retains settled history | next-year offers recomputed | once keys prevent double settlements | `src/farmbench/engine/bees.ts#activePollinationContractColonyIds` | source-verified |

## Trace detail

- **Crop authority.** `CROP_POLLINATION` maps a crop to `[requiredHivesPerAcre, sensitivity]`.
  `pollinationSensitivity(cropId)` returns the second value; `requiredHivesPerAcre` the first.
  `pollinationFactor` returns neutral `1` for a zero-sensitivity crop. For a sensitive crop with
  positive acres, `coverage = min(1, effectiveHives / (acres × required))`,
  `forage = clamp(forageWeather, 0, 1)` and the factor is `1 + 0.15 × sensitivity × (2 × coverage ×
  forage − 1)`, bounded to `1 ± 0.15 × sensitivity`. `canonicalPollinationFactor` composes the
  factor with the shared weather-only `forageWeatherFactor`, so bloom and harvest use one weather
  basis.
- **Bloom tick.** In `agronomy.ts` the field-level and zone-level settlement compute
  `onFarmHiveCount = effectiveHives(state.apiary, rentedColonyIds)` and add
  `rentedHivesForField(state, field.id, year, day)`. The resulting factor is supplied to
  `advanceFieldCrop` and persists into the stand's `qualityHistory` on every flowering tick.
- **Harvest.** `harvestPollinationValueFactor` in `crop-completion-harvest.ts` recomputes the same
  canonical factor with the harvest day's active contract ids and the field seam; the zoned commit
  and whole-field harvest paths use it. Root crops (`potato`, `sugar_beet`) are capped at `1`.
- **No honey.** `createApiarySystem` sets `nectarFlow` to zero for colonies in
  `activePollinationContractColonyIds`; `apiary-harvest-capacity.ts` excludes the same reserved
  colonies from harvestable honey. The colony's honey grade and stored honey lot are unaffected by
  the contract, but no fresh nectar accrues while reserved.
- **No-delivery booking fallback.** At Night settlement, `fulfilledColonies` is derived from live
  colonies whose seam field has a live pollination-sensitive stand with matching crop and
  `bloomOverlapDays > 0`. When zero, `settlementKind` is `booking` and `settlementCents` is the
  25% booking share of the contracted fee. The invariant re-derives this number from the persisted
  kind and fee factor, so the share cannot drift between settlement and validation.
- **Caveat.** The reachable path is internal-only (`PS-02`), so the booking-fee fallback is
  observation-only for cash. Also, a calendar-fallback contract bound to a field without a bloom
  stand can reserve colonies with no possible delivery (`PS-01`).

## Stage gates

- Exposed: **yes** — pollination readouts and contract offers are provider-visible.
- Reachable: **yes for internal crop pollination**; **no for paid pollination income**.
- Executed: **yes** — bloom tick, harvest completion, honey exclusion and settlement run.
- Effective: **partial** — the yield factor changes crop growth and harvest; honey is suppressed
  while rented; the cash fee leg is dead.
- Observable & recoverable: **yes** — field/apairy observations expose factor, deficit and contract
  state.
- Settled & durable: **yes** — persisted quality history, crop yield and NAV.
- Repeatable & economical: **no for the narrow strategy** — without revenue, the economic thesis
  is unproven and structurally blocked.

## Findings touching this stage

- [PS-01 — Low](findings-and-fixes.md#ps-01--low--calendar-fallback-has-no-bloom-stand)
- [PS-02 — Critical](findings-and-fixes.md#ps-02--critical--paid-pollination-rent-out-is-unreachable)
- [PS-05 — Low](findings-and-fixes.md#ps-05--low--no-shipped-scenario-or-driver-exercises-the-paid-loop)


---

## Post-remediation status (2026-12-31)

All findings touching this stage are implemented and verified; see the implementation status table in [findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-12-31) and the commands in [verification.md](verification.md#post-remediation-verification-2026-12-31).
