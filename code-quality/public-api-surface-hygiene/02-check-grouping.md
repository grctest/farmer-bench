# Step 2 — Check grouping against `lat.md/api-barrels.md`

This step verifies that engine facets, domain barrels, and operations facets match the groupings documented in `lat.md/api-barrels.md`, and records proposed moves for misplaced re-exports. All paths and line numbers were verified against source; no files were changed.

## 2.1 Documented groups vs actual files

`lat.md/api-barrels.md` declares four groups:

| Documented group | Doc lines | Expected files | Present? |
|---|---|---|---|
| Top-level barrels | 7-11 | `index.ts`, `public-engine.ts`, `ops-surface.ts` | Yes — all three exist with `@lat` backlinks to `api-barrels#Top-level barrels` |
| Engine facets | 13-17 | `engine-core.ts`, `engine-finance.ts`, `engine-livestock.ts`, `engine-markets.ts`, `engine-operations.ts`, `engine-production.ts`, `engine-misc.ts` | Yes — all seven exist, each backlinked to `api-barrels#Engine facets` |
| Domain barrels | 19-23 | `catalog.ts`, `config.ts`, `core.ts`, `persistence.ts`, `providers.ts`, `runner.ts`, `season.ts`, `tools.ts`, `validity.ts` | Yes — all nine exist, each backlinked to `api-barrels#Domain barrels` |
| Operations facets | 25-29 | `ops-config.ts`, `ops-runner.ts`, `ops-season.ts`, `ops-tools.ts`, `ops-validity.ts`, `ops.ts` | Yes — all six exist, each backlinked to `api-barrels#Operations facets` |

The file-level taxonomy is therefore complete. The problems are in *what each barrel actually contains* and in the aggregation paths.

## 2.2 Misplaced / asymmetric re-exports

1. **Advisories bypass the facet layers.** `public/engine.ts:3-11` imports `AdvisorReport`, `StandingBand`, `StandingReport`, `advisorAdvice`, and `standingRating` directly from `../engine/advisories.ts`. No `engine-*.ts` facet and no `public-engine.ts` exposes them. This violates the doc's statement that engine facets "group the engine surface" (`api-barrels.md:15-17`) and is the direct cause of the two-way entry-point drift recorded in [01-inventory-exports.md §1.4](01-inventory-exports.md). Proposed placement: an advisory export block in the appropriate engine facet (or a new facet) *and* a matching block in `public-engine.ts`, so both engine entry points agree.

2. **Seven livestock stress symbols are stranded in the facet.** `engine-livestock.ts:7-17` publishes them and `public-engine.ts` forwards them, but `public/engine.ts:254-916` omits them (see §1.4). Proposed placement: add the seven names to `public/engine.ts`'s value list so the package-root surface matches the engine-only surface; do **not** delete them from the facet or from `public-engine.ts` (they are live and legitimately public).

3. **`config.ts` is a logging barrel, not a settings barrel.** `public/config.ts:3-8` exports only `LogContext`, `LoggerOptions`, `StructuredLogger`, `createLogger` from `logging.ts`. Settings (`FarmBenchSettings`, `FarmBenchEnvironment`, `LogLevel`, `loadSettings`) and the version constants (`VERSION`, `ENGINE_VERSION`, `SCHEMA_VERSION`) are in `ops-config.ts:3-9`, which `index.ts:8` re-exports directly. `lat.md/api-barrels.md:21-23` groups `config.ts` with "data and primitives," while `lat.md/public-api.md:25-35` documents settings and logging as separate concerns that point at `settings.ts` and `logging.ts` directly. The barrel *name* therefore misleads: an external caller looking for `loadSettings` in `config.ts` will not find it.

4. **Domain/operations barrels are pass-through aliases.** `public/runner.ts:2` → `ops-runner.ts`; `public/season.ts:2` → `ops-season.ts`; `public/tools.ts:2` → `ops-tools.ts`; `public/validity.ts:2` → `ops-validity.ts`; `public/ops.ts:3` → `ops-surface.ts`. `api-barrels.md:21-23` describes the domain barrels as exposing "their layers," but these four expose the operations facets verbatim. This is harmless at runtime (set equality verified in step 1) but conflates the two documented groupings and is the main source of the 1000-export manifest double-counting the same values under multiple import paths.

5. **`storageDecayBu` is published twice under two names.** `engine-markets.ts:23` exports `storageDecayBu` from `engine/drying.ts`, while `engine-markets.ts:73` exports `storageLogisticsDecayBu` as an alias of `engine/storage-logistics.ts`'s `storageDecayBu`. Both reach `public/engine.ts:849-850` and the manifest (`:918-919`). This is a valid alias, not a collision, but the identical name for different functions is a grouping/readability hazard worth a doc note; no removal is proposed because both are supported exports.

## 2.3 Grouping verdict

The documented file taxonomy is intact and no symbol was found in the wrong *layer* (no engine symbol in an ops barrel, etc.). The actionable grouping defects are the two entry-point asymmetries (1, 2) and the misleading `config.ts` name (3); items 4-5 are documentation/clarity issues. Exact proposed fixes and severities are in [findings-and-fixes.md](findings-and-fixes.md) (F-01, F-02, F-05, F-06).
