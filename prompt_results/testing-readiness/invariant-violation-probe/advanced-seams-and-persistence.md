# Advanced seams and persistence boundary

Opt-in advanced systems, the miscellaneous `invariants-extra` seams, and the canonical/persistence boundary. Overall result: **functional with numeric-bound gaps** (`F-05`); the advanced-systems module is the strictest validator in the tree and is the model to copy.

Docs: [[invariants#Invariants#Advanced systems]], [[invariants#Invariants#Foundation and extra]], [[state-seams#State seams#Manure and advanced systems]], [[state-seams#State seams#Catalog references]], [[state-model#State model#Canonical envelopes]], [[error-model#Error model#Validation boundaries]].

## Advanced systems

Source: `src/farmbench/engine/state/invariants-advanced-systems.ts#assertAdvancedSystemsState` (211-226).

Enforced across run configuration, negotiations, delegations, options, competitors, human baselines, climate, management zones/prescriptions, genetics, ecosystem markets, supply shocks, chain audit, automation and realism contracts:

- Every bounded collection goes through `boundedArray` (400 entries, 1052-1061).
- Numbers are checked with finite-aware helpers (`isPositiveFinite`, `isNonNegativeFinite`, `unitInterval`, `optionalPercent`, `optionalNonNegative`; 1174-1226), so `NaN` is rejected.
- Dates are safe-integer year/day pairs (1144-1152), ordering is checked where the domain requires it (`dateAfterOrEqual`, 1125-1137), and ids are unique per collection.
- Cross-references are checked where the state owns them: `herdId` on cohorts/individuals must equal the owning herd (332-374), ecosystem `fieldId` must exist (916-963), active climate regimes must not already have ended (726-736), and active supply shocks must not be expired (1009-1015).
- `assertRunConfig` (385-432) pins spatial cell sizes to 1/5/10 m, booleans for the feature flags, closed difficulty/observability/perturbation vocabularies, and bounded percentages/hours.

Residual (low): `assertGeneticsRecord` (884-907) validates `herdId` as non-empty text but not that the herd exists; `assertAutomation` (164-208) does not check `assetId`/scope references (the execution path records `no_execution_seam` instead). These are referential, not arithmetic, gaps.

## `invariants-extra` seams

Source: `src/farmbench/engine/state/invariants-extra.ts`; each is called from the hub (invariants.ts:134-155, 191-203).

Structurally strong (finite-aware):

- `assertExpansionState` (115-242): VRI zones, postharvest lines/day buckets, transplant batches, protected structures naming real fields and NAV assets, fish ponds with per-acre fingerling caps.
- `assertDiversifiedState` (245-332), `assertLeverageState` (335-422), `assertPowerAvailabilityParity` (429-446), `assertCropAnimalCareState` (449-660), `assertDelegationState` (663-734), `assertScheduledItems` (738-802), `assertAidFilings` (811-852), `assertCertifications` (883-938), `assertValueAddedState` (941-992), `assertHerdWorkState` (1027-1073), `assertHarvestLogisticsState` (1076-1111), `assertGreenhouseState` (1114-1174), `assertMarketRhythmState` (1177-1186), `assertShopState` (1189-1209), `assertWaterOpsState` (1212-1248), `assertAdviceState` (1358-1436), `assertConsultationState` (1439-1522), `assertForageState` (1525-1613), `assertStandingDutiesState` (1616-1672), `assertSprayerHygieneState` (1675-1717), `assertSecurityState` (1719-1756), `assertLandEnterpriseState` (1759-1799), `assertProgramsState` (1809-1843), `assertImageryState` (1846-1892), `assertFarmPlanState` (1895-1950), `assertIncidentState` (1953-1974), `assertOperationsLogState` (1977-2001), `assertVerificationState` (2004-2043), `assertTillageState` (2045-2059), `assertDrainageState` (2068-2128), `assertHistoryAndGradedLots` (2137-2220).

`assertPowerAvailabilityParity` (429-446) returns immediately unless `powerAvailabilityBucketEnabled(state.runConfig)`; when enabled it requires `availabilityFactor` finite 0..1, equal to the derived factor within 1e-6, and consistent with the power gate at 1. This matches [[invariants#Invariants#Foundation and extra]].

### `F-05` (medium): comparison-only numeric checks accept non-finite values

These sites use `< 0` / `> max` without a finiteness test, so `NaN` (and sometimes `Infinity` where only a lower bound is checked) passes:

| Site | Lines | Example accepted value |
| --- | --- | --- |
| `assertConditions` | 873-879 | machine/structure `condition: NaN` |
| `assertDiversifiedState` | 273 | energy-site `decommissionLiabilityCents: NaN` |
| `assertCropAnimalCareState` | 521, 540, 562, 590, 604, 620, 630 | `cropLoadPct`, grazing day, wildlife day, procedure day, health-task `dueDay`, litter %, egg-collect day all `NaN` |
| `assertHerdWorkState` | 1039-1070 | session `costCents`, `scheduledDay`, `fridgeTempC`, drench resistance `NaN` |
| `assertHarvestLogisticsState` | 1093-1106 | `cartCapacityBu`, `starvationRisk`, crew day/cost `NaN` |
| `assertGreenhouseState` | 1121-1172 | `humidityPct`, `degreeHours`, `stickyCount` `NaN` |
| `assertShopState` | 1192-1207 | `bayHours`, job `quoteCents`/`labourHours`/`readyDay` `NaN` |
| `assertWaterOpsState` | 1224-1244 | `frozenFraction: NaN` |
| `assertManureStorageState` | 1303-1353 | facility `capacityKg`/`levelKg`/`conditionPct`, windrow temp, haul kg `NaN` |
| `assertForageState` | 1549-1578 | windrow `moisturePct`/`qualityPct`, lot `valueCentsPerKg` `NaN` |
| `assertSprayerHygieneState` | 1699-1716 | stored `quantityL`, contamination factor `NaN` |
| `assertSecurityState` | 1733-1754 | control `conditionPct` `NaN` |
| `assertIncidentState` | 1965-1968 | `openedDay: NaN` |
| `assertOperationsLogState` | 1987-1991 | `day: NaN` |
| `assertFarmPlanState` | 1909-1917 | `filedDay: NaN` |
| `assertImageryState` | 1873-1880 | `orderedDay`, `confidence` `NaN` |

Why it matters: `src/farmbench/core/canonical.ts` rejects non-finite numbers when hashing (`canonical.ts:99-100`), so a `NaN` admitted by the hub fails later at the canonical/persistence boundary as an unattributed `TypeError` instead of at the owning subsystem. In memory it also silently poisons downstream arithmetic (a `NaN` comparison is always false, so gates such as `condition < 0` stop working).

Fix: use the module's existing finite-aware helpers (`Number.isFinite(value) && value >= 0 && value <= max`) at each row, as `invariants-advanced-systems.ts` already does. Regression: positive - each seam with `NaN` in the listed field throws a `TypeError` naming the seam; negative - the same seam with the field at its lower/upper bound passes.

## Persistence and canonical boundary

Source-verified chain:

- Write: `postLedgerEntry`/`runTick` produce state; `canonicalStringify`/`canonicalHash` (`src/farmbench/core/canonical.ts`) reject non-finite numbers, unsafe integers, circular references and non-plain objects before serializing; `snapshot-storage.ts#writeSnapshotImpl` stores the hash.
- Read: `src/farmbench/persistence/snapshot-storage.ts#parseSnapshotRow` (328-376) recomputes the state hash, raises `STATE_HASH_MISMATCH` on mismatch (339), then calls `assertStateInvariants(state)` (344). A corrupted-but-hash-consistent row is therefore rejected by the hub, matching [[state-model#State model#Canonical envelopes]].
- Restore: `facade.ts#restoreRun` (260-288) refuses a catalog hash mismatch, checks catalog references before cloning, deep-clones, migrates legacy soil, then runs `assertStateInvariants`, `assertNoCatalogReferences` and `assertDomainCapabilities`.
- Catalog reachability: `state-seams.md#Catalog references` says the guard runs "on every facade state transition and at dispatch". It runs at `facade.ts:307` (endPhase entry), `319`/`349` (endPhase commit), `219`/`269`/`279` (create/restore) and `dispatcher.ts:396` (session boot). It is **not** run on each tool-call commit (see `F-08` in [recovery-and-transactions.md](recovery-and-transactions.md)).
