# Honey-humidity-storage farmer — audit index (current-source re-run)

## Scope and evidence basis

Re-run of prompt 35 against current source at HEAD `b170effb`. Narrow lens: warm/humid storage downgrades honey, cool storage crystallizes it, and residue holds force processing; does the model work end-to-end through the public tool surface over a fixed-seed 365-day season (`--seed 1`)? Cattle, poultry, greenhouse and crop-sale trees are out of scope; weather is in scope only as a storage driver.

**Evidence labels**

- `source-verified` — direct read of current `src/farmbench/...` symbol/line.
- `runtime-probed` — Node v26 TS-stripping probe executed (values in stage docs).
- `committed-artifact` — `lat.md/`, catalog JSON, or committed counterfactual lens.

## Verdict

**WORKS WITH OBSERVABILITY/GOVERNANCE GAPS.** The headline gap from the original audit — storage temperature/humidity being caller defaults with no weather linkage — is **fixed**: `relativeHumidityForDay` → `weatherForRunDay` → `settleApiaryWinterAndStorage` → `advanceHoneyStorage` → `apiaryStorageQuality` → `dryStorageSuitability`/`honeyGrade` is live. Storage, grading, residue holds, capacity and sale are functional. Remaining issues are that a storage action overwrites every colony with one caller-chosen climate and that the primary quality/food-safety reads omit persisted storage fields.

**Current open finding count: 3** (1 MEDIUM, 2 LOW). Ranked findings and exact fixes: [findings-and-fixes.md](findings-and-fixes.md).

## Stage map

| Stage | Document | Bottom line |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Grade/storage conditions in observation; quality tool omits storage state. |
| 2. Harvest capacity | [stage-2-harvest-capacity.md](stage-2-harvest-capacity.md) | `harvestCapacity` + extraction labour real. Works. |
| 3. Storage conditions | [stage-3-storage-conditions.md](stage-3-storage-conditions.md) | Humid→processing, cool→crystallized/B. Works; one-climate overwrite. |
| 4. Weather linkage | [stage-4-weather-linkage.md](stage-4-weather-linkage.md) | Weather reaches stored honey via nightly settlement. Works. |
| 5. Residue holds | [stage-5-residue-holds.md](stage-5-residue-holds.md) | Withdrawal/residue block sale across outlets. Works. |
| 6. Sale and grade | [stage-6-sale-and-grade.md](stage-6-sale-and-grade.md) | `buyerChannelGate` + grade multipliers settle cash. Works. |
| 7. Profit | [stage-7-profit.md](stage-7-profit.md) | Committed `dry-store` vs `humid-store` lens exists (priced proxy). |

## Previously reported, now resolved (no longer reproducing)

- **No profitable fixed-seed storage season** — resolved: `lotLens('honey-humidity-storage-farmer','dry-store','humid-store')` at `lifecycle-drivers-environmental.ts:907`. `committed-artifact`.
- **Explicit gap check: weather never reaches stored honey** — resolved: `bees-winter-storage.ts:107-130` rolls weather-derived temp/humidity into stored conditions each tick; the caller-default concern is now only about the storage *action* args (F35-02). `source-verified`.
- **Storage action unrouted** — resolved: `manageBeesCore` routes `storage`/`dry_storage` (`registry-livestock-bees.ts:144-145`). `source-verified`.
- **Storage quality fixed regardless of conditions** — resolved: `dryStorageSuitability` responds to temp/humidity/moisture/days. `runtime-probed`.
