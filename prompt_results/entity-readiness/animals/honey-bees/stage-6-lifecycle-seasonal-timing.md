# Stage 6 — Lifecycle and seasonal timing: right, too early, too late

Verdict: **Partially functional** (Exposed ✓, Reachable partial — HB-02, Executed ✓, Effective partial, Observable partial — HB-02, Settled ✓, Repeatable fail — HB-03). Findings: HB-02, HB-03, HB-08, HB-09.

## Public tool/action and exact schema

| Tool / action | Schema |
|---|---|
| `manage_bees action=establish` (timing of colony creation) | Generated closed `manage_bees` schema |
| `manage_bees action=split` with `colonyId`, `inventoryLotId` (colony-split lot) | Same schema; `hiveCount`/`colonyId` are in `COMMON_TOOL_ARG_KEYS` |
| `manage_bees action=requeen` / `treat` | Same schema; recovery/withdrawal ticks derive from catalog, not from caller |

## Registration and availability predicate

Single `manage_bees` entry (`tools/livestock/apiary.ts:41-53`); no additional phase/domain lock beyond `M/A/E`. The opportune-time gate is entirely in the handlers and in `deriveSplitReady`.

## Handler

`manageBeesSplit` (`registry-livestock-bees-actions.ts:808-1040`) checks colony liveness/queenright (`:832-845`), population ≥ `rules.starting_population` 20,000 (`:862-873`), 30-colony cap (`:874-880`), no treatment/withdrawal (`:881-893`), a `colony-split` lot, and ID uniqueness (`:931-941`); halves population, honey, syrup, deficit and value between parent and a new daughter (`:942-1009`), marks the daughter `queenless`, and posts a `veterinary`/`inventory` cost (`:1010-1026`).

**HB-02:** `deriveSplitReady` is **not called** by the split handler. The observation/alerts advertise readiness at population ≥ 10,000 plus syrup ≥ 5 kg (`bees.ts:215-239,714-721`), but the handler requires 20,000 population and ignores health and syrup; a colony can be advertised ready and still be rejected, or be split when `deriveSplitReady` says no.

**HB-03:** daughter ID is `B-${state.apiary.length + 1}` (`:931`) rather than the shared high-water mark from `nextColonyId` (`registry-livestock-bees.ts:35-49`). After a winter loss removes a high-id colony, `length + 1` can name an existing colony → `VALIDATION_ERROR`; after a split, a later `establish` can allocate the same id → duplicate caught by `invariants.ts:815` at the next tick.

## Engine mutation

Season clock: catalog nectar season days 60–240, treatment duration 42 days + 14-day withdrawal (56 days), requeen recovery 25 days, winter loss 25–35% (`apiary.json`, `calibrated-livestock.ts#apiaryWinterSurvivors:313-321`, `#winterLossFraction:363+`). Winter loss is applied at day 365 night with per-colony seeded draws and removed colonies dropped from `state.apiary` and `state.apiarySeams` (`bees.ts:1230-1291,1480-1486`). Winter risk is published by `deriveWinterRisk` (`bees.ts:242-250`) and surfaced in observation (HB-02's readiness mismatch applies to splits only).

**Horizon arithmetic (source-verified):** establishment day 1 → treatment window 42+14 = 56 days → nectar flow ends day 240 → winter settlement day 365 → split/requeen recovery 25 days would extend past day 365 if a split is made at the very end of the year. A full establishment→treatment→harvest→winter→split cycle fits only if the split is made before ~day 340; the code does not gate "too late" splits by season or remaining horizon.

## Scheduler / Night caller

`createApiarySystem` runs each tick (`systems.ts:187-189`); winter loss and deficit assessment run only at the prescribed night checkpoints (`bees.ts:1230-1291`, `bees-winter-storage.ts:55-69`). Splits/establishes are immediate tool mutations, not scheduled orders.

## Persisted state and invariants

`queenStatus`, `requeenUntilTick`, `winterLossAppliedYearIndex`, `springSurvivors`, `starvationTicks`, `syrupReserveKg` persist in `state.apiary`; unique colony IDs enforced at `invariants.ts:815`; colony/id bounds at `invariants-livestock.ts:280-339`.

## Observation / alert

`get_apiary_quality` publishes `splitReady` and `winterRisk` with an enabling tool (`foundation.ts:590-594`); `apiaryAlerts` emits `apiary:split` (`:714-721`) and `apiary:feed` (`:692-702`). The advertised split action is not always executable (HB-02).

## Ledger / NAV settlement

Split charges the `colony-split` lot to `veterinary`; value is split by population ratio (`registry-livestock-bees-actions.ts:968-1009`), so splitting does not mint hive value. Winter losses remove the asset from NAV on the next tick (`bees.ts:1273-1277`, `scoring.ts:552`).

## Evidence matrix

| Gate | Status | Evidence | Class |
|---|---|---|---|
| Exposed | Pass | Actions present in closed `manage_bees` schema | source-verified |
| Reachable | Partial | Handler gate stricter/different from published readiness (HB-02) | source-verified |
| Executed | Pass | Split mutates parent+daughter and posts cost | source-verified |
| Effective | Partial | Lifecycle clocks are real; late split / regrowth starvation are partial (HB-08/HB-09) | source-verified |
| Observable + recoverable | Partial | Readiness alert can be wrong (HB-02) | source-verified |
| Settled + durable | Pass | Value split and winter asset removal are balanced | source-verified |
| Repeatable + economical | Fail | Split ID collision after losses (HB-03); no season guard on late splits | source-verified |

## Findings

HB-02 (High), HB-03 (High), HB-08 (Medium), HB-09 (Medium). See `findings-and-fixes.md`.
