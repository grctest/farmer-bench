# Verification record — sheep flock audit

## Authorization and what was actually executed

- **Executed:** read-only inspection of current `src/`, all non-test `lat.md/*.md`, root `README.md` and `CHANGELOG.md`; targeted `grep`/`read` of symbols named in prompt §4; directory creation and writing of this audit folder only.
- **Not executed (explicitly):** `bun test`, `bun run check` / the full check chain, any live model provider, any public-dispatcher probe, any source/test/catalog/config/`lat.md/` modification. A fixed-seed public-dispatcher probe requires explicit operator authorization that was **not** granted. Therefore **runtime behavior is not re-probed** and no finding or verdict claims runtime success.

## Evidence-label ledger

| Label | Used in this folder for | Present? |
|---|---|---|
| `source-verified` | Every code-path, symbol, constant and arithmetic claim, derived by reading current `src/` during this audit | Yes — dominant label |
| `committed-artifact` | Design intent from `lat.md/*`, root README/CHANGELOG, catalog rows treated as shipped data, published reference profitability | Yes — clearly marked where used |
| `runtime-probed` | Would require an executed dispatcher probe | **No** — none performed |
| `historical` | Prior audit IDs/reports used only as map/context | Yes — `lat.md/agent-readiness.md` sheep section used as implementation map only; no status inherited from it |

## Stage-gate summary (seven gates)

| Stage | Exposed | Reachable | Executed | Effective | Observable/recoverable | Settled/durable | Repeatable/economical |
|---|---|---|---|---|---|---|---|
| 1 Identity/acquisition | Pass | Pass | Pass | Pass | Pass | Pass | Partial (SH-02, SH-03) |
| 2 Housing/siting | Pass | Pass | Pass | Pass | Partial (no sheep-specific pre-purchase brief) | Pass | Partial (SH-03) |
| 3 Ration/copper | Pass | Pass | Pass | Partial (SH-01) | Partial (SH-06) | Pass | Partial (SH-05) |
| 4 Weather/thermal | Pass | Pass | Pass | Partial (SH-13) | Pass | Pass | Partial (SH-10) |
| 5 Health/biosecurity | Pass | Pass | Pass | Pass | Partial (SH-06, SH-12) | Pass | Partial (SH-09) |
| 6 Breeding/lifecycle | Pass | Pass | Pass | Pass | Pass | Pass | Partial (SH-07, SH-08, SH-15) |
| 7 Daily chores | Pass | Pass | Partial (SH-11) | Pass | Pass | Pass | Partial (SH-11) |
| 8 Products/grading | Pass | Pass | Pass | Partial (SH-04) | Pass | Pass | Partial (SH-04) |
| 9 Sell/cull/price | Pass | Pass | Pass | Partial (SH-04) | Pass | Pass | Partial (SH-04) |
| 10 Manure | Pass | Pass | Pass | Partial (SH-14) | Pass | Pass | Partial (SH-14) |
| 11 Death/disposal | Pass | Pass | Pass | Pass | Pass | Pass | Partial (SH-09) |
| 12 Profit/invariants | Pass | Pass | Pass | Pass | Pass | Pass | Not verifiable (no runtime probe; SH-11, SH-15) |

"Pass" always means source-verified presence of a live caller, never that a dispatcher run was observed succeeding.

## Caller checks performed (prompt §4)

- `TOOL_REGISTRY` assembled once (`tools/registry.ts:380`); duplicate names throw at `:432-441`; `buy_livestock`/`manage_livestock`/`sell_product`/`shear_wool`/`husbandry_task` each appear once. `providerVisibleTools` (`:520`) excludes placeholders; `exportToolSchemas` (`:586`) projects closed schemas.
- `availableToolsForState` (`:498`) enforces phase, `available`, `prerequisite`, external-labour and livestock-only gating; dispatcher re-checks at `runner/dispatcher.ts:1106`, `:1073`.
- `validateToolArgs` (`runner/tool-validation.ts:39`) and `normalizeToolArgKeys` (`tools/registry-types.ts:276`) are invoked at `dispatcher.ts:1169` and `:1385-1389` respectively; camelCase wins over snake aliases; `head`→`headCount`, `quantity`→`quantityKg`.
- `invokeTool` (`dispatcher.ts:798`) enforces round budgets, idempotency key (`:775`), state availability, 3-strike locking (`duplicate lock` at `:1137-1152`), result-code narrowing (`:1408`), owner-capability blocks (`:1037`) and bankruptcy gate (`:1094`).
- Handlers checked for success **and** rejection: buy (`UNKNOWN_SPECIES`/`VALIDATION_ERROR`/`HOUSING_CAP_EXCEEDED`/`INSUFFICIENT_FUNDS` with unchanged state), minerals (`INSUFFICIENT_INVENTORY`/`VALIDATION_ERROR`), copper outcome (`OK` with warning), sale (`INVALID_SALE`/`INSUFFICIENT_INVENTORY`/gate codes), shear (`ALREADY_SHEARED`/`WRONG_SPECIES`/`EMPTY_HERD`), vet (`VALIDATION_ERROR`/`INSUFFICIENT_FUNDS`).
- Economics/trust: caller price keys rejected (`registry-livestock-sales.ts:283-295`; filtered from fallbacks at `input-schema-fallbacks.ts:18-39`); state-derived grade/withdrawal/health used instead.
- Units/integers: `head` safe-integer (`registry-livestock-sales.ts:1137`), sale `quantity` safe-integer (`:432`), genetics ids stable, manure kg finite/non-negative (`invariants-livestock.ts:269`), money integer cents (`core/money.ts`).
- Phase/horizon: breed/gestation night-only (`livestock-breeding.ts:244`); annual shear keyed to `yearIndex` (`animal-enterprises.ts:207`); copper withdrawal `28*4=112` ticks (`livestock-nutrition.ts:563`); 147-day ewe gestation vs 150-day catalog string (SH-07).
- Persistence across a tick: herd breeding/manure/treatments/care/wool stamp are fields of `FarmState`; `runTick` (`tick.ts:80`) checks invariants; snapshots persist and re-validate state (`persistence/snapshot-storage.ts`).

## Numeric sanity (source-derived arithmetic, not runtime)

- Copper dose: `160 mg/kg × quantityKg / head`; toxic at `50 mg/head` (`livestock-nutrition.ts:62`, `:64`). A 40-head flock dosed 12.5 kg gets 50 mg/head → severity 1 → 8 deaths (20%), health penalty 28, vet fee 5000 + 750×40 = 35,000¢, withdrawal 112 ticks.
- Wool: 40 head × 3.5 kg / 0.45359237 ≈ 309 lb × 113¢ ≈ 34,917¢ at grade A (`animal-enterprises.ts:23-25`, `:211-212`).
- Lamb: catalog 180¢/lb (`catalog/data/products/livestock.json`); market weight 55 kg ≈ 121 lb (`livestock-growth.ts:80`) ≈ 21,780¢/head at grade multiplier 1.
- These are static computations from constants only; they do **not** establish a profitable season.

## Bottom line

Technical support: **Partially functional** — most of the loop has live callers, with five High gaps documented. Economic viability: **Not verifiable** in a source-only audit. Overall: **Partially functional**. Severity counts: 0 Critical, 5 High, 7 Medium, 3 Low.
