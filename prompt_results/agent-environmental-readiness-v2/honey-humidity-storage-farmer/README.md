# Honey-humidity-storage farmer — audit index (renewed analysis, 2026-11-30 current-source trace)

## Scope and evidence basis

Renewed 2026-11-30 by current-source trace for prompt 35. Narrow lens and scope are unchanged from the prompt. No live model provider invoked; fixed seed `--seed 1` is the persona's planning seed.

**Evidence labels**

- `source-verified` — direct read of current `src/farmbench/...` symbol/line.
- `runtime-probed` — Node v26 TS-stripping probe executed (values in stage docs).
- `committed-artifact` — `lat.md/`, catalog JSON, or committed counterfactual lens.

## Verdict

**Renewed 2026-11-30: profitable storage lens, weather→honey chain, tool route and graded quality are resolved. 3 findings remain (1 Medium, 2 Low): stale moisture/purity names, one climate broadcast to all colonies, storage state missing from quality tool.**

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
