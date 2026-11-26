# Verification — `cover_mix` individual-entity audit

## Method

1. Read the full prompt (`plan-prompt/crops-15-cover-mix.md`) and all required design docs: every non-test `lat.md/*.md` file (excluding `lat.md/tests/**` and `lat.md/.cache/**`), root `README.md` and `CHANGELOG.md`. `plans/` and `deferred/` were not used for status. The current map (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`) was read as design intent, not as proof of current behavior.
2. Adopted the persona: seed 3 (fixed, recorded), ruleset `standard`, shipped default opening farm, 365-day / 1460-tick horizon, goal of interseeding the 70/16/7 lb/ac rye/clover/radish blend and booking N/quality/weed/service value into the next crop with no saleable lot.
3. Re-derived reality from current `src/` first: `TOOL_REGISTRY` → `providerVisibleTools` / `exportToolSchemas` → `availableToolsForState` → `validateToolArgs` / `normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Searched for callers of every named helper in the prompt.
4. Prior audits were not consulted to establish status; existing sibling entity-readiness folders were only listed for folder-name conventions.

## Evidence policy

| Class | Used? | Notes |
|---|---|---|
| `source-verified` | Yes | All findings and stage verdicts derived from direct reads of current `src/` with file:line symbols. |
| `committed-artifact` | Referenced only | README/CHANGELOG statements (e.g. reference-year profitability) are dated artifacts, not proof of today's source behavior for this entity. |
| `runtime-probed` | **No** | No dispatcher probe, `bun test`, full check chain, or live provider was run. No runtime success is claimed. |
| `historical` | Not used | Prior audit statuses were not used. |

Source-derived arithmetic can prove an impossibility (e.g. a null-yield crop can never accrue yield-scaled uptake; a discard-and-void credit can never post) but cannot prove that a dispatcher path succeeds. Runtime behavior is explicitly **not re-probed** (dispatcher probes not authorized).

## Coverage of the 13 stages

All 13 stages in §3 were written with an evidence matrix and the full trace (public tool/action + exact schema, registration/availability predicate, handler, engine mutation, scheduler/Night caller, persisted state + invariants, observation/alert, ledger/NAV settlement, exact source symbols with file:line, evidence class) and all seven gates.

Cross-cutting checks performed:

- **Exposed / duplicate registration:** `TOOL_REGISTRY` assembled once (`tools/registry.ts:380`); duplicate names throw at `#TOOL_BY_NAME:432-441`; no duplicate cover-mix tools found. `providerVisibleTools:520`, `exportToolSchemas:586`.
- **Reachable / availability:** `availableToolsForState:498`, `isToolAvailableInPhase` (`registry-types.ts:118`), `graze_cover_crop` livestock gate (`registry/intercropping.ts:53`), `plant_field` required-arg alternatives (`registry.ts:262-266`), alias normalization (`registry-types.ts:206,276`), dispatch validation (`tool-validation.ts:39`).
- **Executed / handler → mutation:** planting (`registry-work-order-planting.ts:385`, `crop-completion.ts:1397`), termination (`registry-work-orders.ts:1412`, `crop-operations.ts:963`, `crop-completion.ts:1431`), scheduler (`scheduler/index.ts:1623,1674`), settlement (`markets.ts:654`, `elevator.ts:755`).
- **Caller-controlled economics / units / ints:** `settledLotPriceCents` (`market-sale-paths.ts:108`), `sellSpotLot` cap fallback (`markets.ts:697`), caller-price rejection (`markets-tool-sell-spot.ts:123`), `assertNonNegativeInteger`/safe-cents guards (`core/money.ts`, `harvest.ts:418`), lb/ac→kg/ha conversion (`crop-completion.ts:772`).
- **ID uniqueness / phase / horizon / tick persistence:** crop IDs (`schemas.ts:43,58`), catalog duplicate guard (`crops.ts:94`), phase declarations, `runTick` (`tick.ts:80`), phase/year boundaries (`facade.ts#endPhase`), snapshot dedup (`persistence/snapshot-storage.ts#writeSnapshotImpl`).
- **Rollback / duplicate registration / schema parity:** dispatcher `invokeTool`/`invokeBatch` (`dispatcher.ts:798,1557`), dry-run wrapping (`registry.ts:198-215`), generated schema fallbacks (`registry.ts:217-256`), grain-handling `cover_crop` class (`catalog/grain-handling.ts:26`).

## What was verified as correct (no finding)

- Catalog identity, name, 0/25 °C × 750 GDD, null price/yield/fs25 rate, 38 lb/ac N credit and 5,000¢/ac service-credit fields, three 18k/60k/25k seed rows and 70/16/7 blend with 0.6 stand fraction are all present and schema-validated (`cover_mix.json`, `schemas.ts`, `seed-populations.ts`, `crops.ts`).
- `sell_spot` correctly refuses a null-price crop and echoes ignored caller-price arguments (`markets-tool-sell-spot.ts:123-158`); `GRADE_DISCOUNTS` and `buildSettlementTicket` cannot create cash from a null price.
- The standard cover path does not mint a saleable grain lot for `cover_mix` (early return at `crop-completion.ts:767`), and no grain-handling/moisture/grade path is wrongly applied to the cover termination.
- Companion intercrop/graze/terminate handlers are real state-mutating tools (for clover/vetch/cereal_rye, not cover_mix).
- General physics (soil, weather, trafficability, nutrient pools, ledger balance, invariants, work-order binding/activation) are wired and validate state; no harness-crash path was identified from source for the standard cover path.

## What was not verified

- No live dispatcher run, no full check chain, no provider call, no fixed-seed cover-mix NAV counterfactual. Technical-support verdicts are source-verified; economic viability is source-proven absent for the service credit but a runtime profitability number is not claimed.
- `realism_v1` zoned seams are traced but not probed; CM-14 is source-derived only.
- No claim is made about seed 1/3 generic whole-farm profitability proving this entity profitable; the published reference is whole-farm and crop-agnostic (committed-artifact).

## Final verdict recap

- **Overall: Not functional.**
- **Technical support: Not functional (source-verified).**
- **Economic viability: Not functional / Not verifiable.**
- Findings: **Critical 2 / High 4 / Medium 6 / Low 2** (`CM-01` … `CM-14`).
