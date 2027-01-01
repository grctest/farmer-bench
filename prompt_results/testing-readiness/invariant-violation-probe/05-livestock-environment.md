# 05 — Livestock, waste and environment

## What the docs require

- `lat.md/livestock.md` says `HERD_HOUSING_CAPS` bounds capacity (layer
  1500, broiler 2500, beef_cow_calf 40, feedlot 60, sheep 80, swine 100,
  dairy_cow 40, guardian_dog 4), and an agent cannot raise the cap through
  a tool argument.
- `lat.md/livestock-systems.md` says housing capacity is enforced by
  `checkHousingCapacity` with `HOUSING_FULL`, and herd welfare is a derived
  0..100 index.
- `lat.md/invariants.md` (`Livestock and community`, `Sensing, water, waste,
  manure`) documents herd reserve/health/sow bounds, apiary colony condition,
  waste spill clocks, manure nutrient accounting and manure-storage mass
  conservation.
- `lat.md/environmental-systems.md` documents manure application nutrient
  conversion, setbacks/winter rules and waste handling.

## Guards inspected

| Guard | Source | Behaviour |
|---|---|---|
| `assertHousingInvariants` | `src/farmbench/engine/housing.ts:727` | Validates housing/paddock shapes, herd housing/paddock references, and assigned head <= `capacityHead`. |
| `assertLivestock` | `src/farmbench/engine/state/invariants-livestock.ts:514` | Calls housing invariants, checks herd reserves, `healthPct`, `sowHead <= MAX_SOW_HEAD`, vaccination/depth/milking seams, apiary colony condition and id high-water marks. |
| `assertWasteState` | `src/farmbench/engine/state/invariants-waste.ts:1` | Bounds collection dates, unique spill ids, positive quantity, known field, clock consistency and `reportingThresholdStatus === 'unconfigured'`. |
| `assertManureApplicationRecords` | `src/farmbench/engine/state/manure-invariants.ts:27` | Requires nutrient arithmetic (`applied = yearOne − volatilized`, per-acre × acres), known method, provisional evidence, clock consistency. |
| `assertManureStorageMassConservation` | `src/farmbench/engine/state/manure-invariants.ts:322` | Reconciles facility levels against `filled − applied − hauled − windrowFeed − clampLoss` within 1 kg, cap checks and windrow feedstock reconciliation. |
| `assertFoodBankIntake`, `assertSubscriptions`, `assertCommunityEquipmentLoans` | `src/farmbench/engine/state/invariants-community.ts` | Community seams as reached from the hub. |

## Runtime probes (`runtime-probed`)

| Probe | Guard fired | Returned code / error | Verdict |
|---|---|---|---|
| Herd 60 head in a 10-head housing | `assertHousingInvariants` | `TypeError: housing HSG-1 over capacity (60/10)` | rejected |
| Herd referencing unknown housing `NOPE` | `assertHousingInvariants` | `TypeError: herd H-001 references unknown housing NOPE` | rejected |
| Negative `feedReserveKg` | `assertLivestock` | `TypeError: herd H-001 has an invalid reserve or output` | rejected |
| `healthPct = 101` | `assertLivestock` | `TypeError: herd H-001 health must be between 0 and 100` | rejected |
| `sowHead = 9` | `assertLivestock` | `TypeError: herd H-001 sow count must be 0..8` | rejected |
| Negative `head = -1` | `assertNonNegative` | `TypeError: state contains a negative or unsafe quantity: livestock.H-001.head=-1` | rejected |
| Apiary `queenStatus = "recovering"` without `requeenUntilTick` | `assertLivestock` | `TypeError: colony B-1 has invalid condition` | rejected |
| `apiaryColonyHighWater = 4` with live `B-5` | `assertLivestock` | `TypeError: apiary colony high-water mark is behind live ids` | rejected |
| Manure storage levels 10 vs expected 20 | `assertManureStorageMassConservation` | `TypeError: manure storage mass is not conserved` | rejected |
| Waste spill clock 9999 ticks on a day-1 state | `assertWasteState` | `TypeError: waste spill record SP-1 is invalid` | rejected |
| Manure application with wrong native-nitrogen arithmetic | `assertManureApplicationRecords` | `TypeError: manure application nutrient record is invalid` | rejected |
| Manure application with volatilized > year-one available | `assertManureApplicationRecords` | same | rejected |
| Manure application with inconsistent clock | `assertManureApplicationRecords` | `TypeError: manure application date is inconsistent` | rejected |
| Manure application with unknown method | `assertManureApplicationRecords` | `TypeError: manure application record is invalid` | rejected |
| Valid manure application fixture | all guards | no throw | pass |
| Unbound herd `layer` with head 1501 (cap 1500) | none | **no throw** | **accepted — F2** |
| Unbound herd `dairy_cow` 41 (cap 40), `beef_cow_calf` 41, `swine` 101, `guardian_dog` 5 | none | **no throw** | **accepted — F2** |

## Finding F2 — species housing caps are not enforced by the invariant hub

`assertHousingInvariants` only compares assigned head against a bound
`housings` entry's `capacityHead`. A herd with no `housingId` (the legacy and
range path) is never checked against its published species cap
`HERD_HOUSING_CAPS[herd.speciesId]`. The full `assertStateInvariants` accepts
a layer herd with 1501 head (cap 1500) and analogous over-cap herds for
dairy_cow, beef_cow_calf, swine and guardian_dog.

The tool surface (`buy_livestock`, `move_herd`) is expected to reject the
purchase/move, so this is a forged/migrated-state gap; because the prompt's
invariant probe explicitly lists "over-capacity herds", it is still a real
hole in the invariant gate.

### Exact fix

In `src/farmbench/engine/state/invariants-livestock.ts#assertLivestock`
(inside the `for (const herd of state.livestock)` loop, near the existing
`healthPct` and `sowHead` checks around lines 544-559):

```ts
const speciesCap = HERD_HOUSING_CAPS[herd.speciesId as keyof typeof HERD_HOUSING_CAPS];
if (speciesCap !== undefined && herd.head > speciesCap) {
  throw new TypeError(
    `herd ${herd.id} exceeds species housing cap (${herd.head} > ${speciesCap})`,
  );
}
```

Import `HERD_HOUSING_CAPS` from `../livestock-constants.ts`. Add a property
test that an unbound herd above each documented cap fails the hub.

## Observation about optional seams

The manure application record lives at
`extendedSystems.compliance.manureApplicationRecords` (not under
`extendedSystems.manure`). Optional seams return early when absent, so a
payload placed under an unused seam key is invisible to the hub. That is the
intended optional-seam contract; the boundary schema is responsible for
rejecting unknown keys before persistence.

## Evidence

- `runtime-probed`: table rows above.
- `source-verified`: `invariants-livestock.ts:514-630`, `housing.ts:312-358`,
  `housing.ts:727-796`, `manure-invariants.ts:27-126`,
  `manure-invariants.ts:322-374`, `invariants-waste.ts:1-79`,
  `invariants-community.ts`.
- `doc-verified`: `lat.md/livestock.md`, `lat.md/livestock-systems.md`,
  `lat.md/environmental-systems.md`, `lat.md/invariants.md`.

## Post-implementation resolution

`assertLivestock` now rejects an unbound herd (no `housingId`/`facilityId`)
above `HERD_HOUSING_CAPS[speciesId]`, closing canonical F2. A bound housing or
catalog facility still supplies the larger capacity authority. Regression cases
in `tests/unit/engine/invariants-wave10-livestock.test.ts`.
