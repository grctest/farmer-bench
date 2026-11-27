# Verification — dairy cow audit

## 1. Evidence policy applied

| Class | Used? | Meaning in this audit |
|---|---|---|
| `source-verified` | Yes | Read directly from current `src/farmbench/**` during this audit. Highest weight for defects and live wiring. |
| `committed-artifact` | Yes | README/CHANGELOG/lat.md and reference JSON prose. Dated evidence of intent/committed state, not proof today's source behaves identically. |
| `runtime-probed` | **No** | No dispatcher probe, provider call, `bun test`, or full check chain was run (not authorized). No claim uses this class. |
| `historical` | No | Prior audit folders were not consulted for status; `lat.md/agent-readiness*`/remediation notes were read as current map only. |

Seed/ruleset/opening/horizon for any evidence: **none executed**. Source arithmetic is expressed against the documented 365-day / 1460-tick horizon, default `standard` ruleset, `herd` livestock detail, canonical opening. Reference profitability figures are `committed-artifact` and belong to the crop-and-layer script (seeds 1–3: −2,103,118 / −2,968,792 / +431,722 cents per `README.md:3`).

## 2. Trace spine verified (single source ordering)

`TOOL_REGISTRY` (`src/farmbench/tools/registry.ts:380-429`) → `TOOL_BY_NAME` duplicate check (`:432-441`) → `providerVisibleTools` (`:520-522`) → `exportToolSchemas` (`:586+`) → `availableToolsForState` (`:498-517`) → `validateToolArgs` (`src/farmbench/runner/tool-validation.ts:39-71`) / `normalizeToolArgKeys` (`src/farmbench/tools/registry-types.ts:276+`) → `invokeTool` (`src/farmbench/runner/dispatcher.ts`) → handler → engine mutation → `createLivestockSystem`/`advanceHerdForTick` (`engine/livestock.ts:332,510`; `engine/livestock-tick.ts:536`) → Night detail/disease passes → `buildObservation` (`engine/observe.ts`) → `postLedgerEntry` (`engine/ledger.ts`) → `scoreFarmRun` (`engine/scoring.ts`) → `assertStateInvariants` (`engine/state/invariants.ts`).

## 3. Seven-gate result matrix

| Stage | Exposed | Reachable | Executed | Effective | Observable/recoverable | Settled/durable | Repeatable/economical | Stage verdict* |
|---|---|---|---|---|---|---|---|---|
| 1 Identity/acquisition | PASS* | PASS* | PASS | PASS | PARTIAL (DC-06, DC-09) | PASS | PARTIAL (no min head) | Partially functional |
| 2 Housing/siting | PARTIAL (DC-06) | PARTIAL | PASS | PARTIAL (DC-07) | PASS | PASS | PARTIAL | Partially functional |
| 3 Ration/nutrition | PASS | PASS | PASS | PARTIAL (DC-05) | PASS | PASS | PASS | Partially functional |
| 4 Weather/thermal | PASS | PASS | PASS | PARTIAL (DC-07) | PASS | PASS | PASS | Partially functional |
| 5 Health/biosecurity | PASS | PASS | PASS | PARTIAL (DC-03, DC-04) | PASS | PASS | PARTIAL | Partially functional |
| 6 Breeding/lifecycle | PASS | PASS | PASS | PARTIAL (DC-01) | PASS | PASS | PARTIAL | Partially functional |
| 7 Daily chores | PASS | PASS | PARTIAL (DC-02) | PARTIAL (DC-02) | PARTIAL | PASS | PARTIAL | Partially functional |
| 8 Products/grading | PASS | PASS | PASS | PARTIAL (DC-12) | PASS | PASS | PASS | Partially functional |
| 9 Sale/cull | PASS | PASS | PASS | PASS | PASS | PASS | PASS | Fully functional (technical) |
| 10 Byproducts/manure | PASS | PASS | PASS | PASS | PASS | PASS | PASS | Fully functional (technical) |
| 11 Death/disposal/failure | PASS | PASS | PASS | PARTIAL (DC-03/04) | PASS | PASS | PARTIAL | Partially functional |
| 12 Profit/invariants/repeat | PASS | PASS | PASS | PARTIAL (DC-13) | PASS | PASS | PARTIAL (DC-13) | Partially functional |

\* Exposed = exactly one registry entry, correct phase/domain, provider-visible, schema admits handler args. `buy_livestock` is registered once at order 81.1 with phase M/A/E (`livestock.ts:23-34`) and no duplicate (`registry.ts:432-441`). `manage_livestock` is registered once at order 81 (`livestock.ts:8-22`). `manage_dairy` is registered once at order 94.5 (`animal-care.ts:1231-1238`). `sell_product`/`cull_livestock` are single registrations. Stage verdicts are technical-support verdicts; economic support is separately **Not verifiable** (DC-13).

## 4. Positive/negative checks performed by source inspection (not probes)

- **Duplicate registration**: `TOOL_BY_NAME` throws on duplicates (`registry.ts:434-437`); no duplicate dairy tool names found in registry arrays.
- **Caller economics**: `sellLivestockProduct` rejects any price arg (`registry-livestock-sales.ts:283-295`); `cull_livestock` ignores caller price and uses `defaultCullPriceCentsPerHead` (`animal-care.ts:689-711`); caller `tankTempC` is echoed in `ignoredArgs` (`registry-livestock.ts:994-999`, `registry-livestock-sales.ts:268-281`).
- **Units/integers**: milk yield converted lb→kg with `MILK_LB_PER_KG` (`dairy-operations.ts:21,59-64`); collect value is a safe integer (`registry-livestock.ts:909`); sale revenue must be a safe integer (`registry-livestock-sales.ts:796`); purchase `costCents` must be a safe integer (`registry-livestock-sales.ts:1232`).
- **ID uniqueness**: notice ids use `uniqueNoticeId` (e.g. `livestock-tick.ts:615,649,716`); genetics/purchase ids use sequence suffixes (`registry-livestock-sales.ts:1349`); core invariant sweeps twelve id collections (`invariants.ts:811`).
- **Phase/horizon**: mastitis, SCC decay, dry-off, gestation calving and disease are gated on `night` (`livestock-tick.ts:681,713,752`); all four phases advance the tick (`simulation.md:9-11`, `clock.ts`).
- **Tick persistence**: tank temperature, lactation day, SCC, mastitis, missed milkings and milk components are written to `HerdState` each tick (`livestock-tick.ts:1144-1155`), so the cold chain and lactation clock survive a tick and a year boundary.
- **Rollback**: rejections return `{state}` unchanged or decrement only the consumed product bucket (`registry-livestock.ts:845-882`); gate failures return the incoming state (`livestock-sale-gate.ts:271-322`); no receivable is posted on a blocked sale (verified in `sellLivestockProduct` block branches).

## 5. Named-helper caller check

| Symbol | Live callers (source) | Works? |
|---|---|---|
| `parseAnimalCatalog` | `catalog/animals.ts:13` | Yes |
| `createLivestockSystem` | `engine/systems.ts:185` | Yes |
| `HERD_HOUSING_CAPS` / `HERD_CAPACITY_CAPS` | `livestock-tick.ts:741`, `registry-livestock-sales.ts:1156` | Yes (duplicated, DC-11) |
| `SPECIES_RATIONS`, `evaluateRation`, `heatIntakeFactor` | `livestock-husbandry.ts:204,411`; `registry-livestock.ts:400` | Yes (health half missing, DC-05) |
| `COLOSTRUM_WINDOW_DAYS`, `giveColostrum` | `registry-livestock-followups.ts:797` | Yes |
| `SPECIES_GROWTH_CURVES`, `weightAtAgeKg` | `livestock-cohorts.ts:265,605`; `livestock-detail-tick.ts:143` | Yes |
| `selectionIndex`, `selectMatings` | `livestock-genetics.ts:238`; advisory tool only | Advisory (DC-01) |
| `BREEDING_WINDOWS`, `advanceGestation` | `livestock-tick.ts:579`; `registry-livestock-husbandry.ts:1420` | Yes |
| `woodLactationYieldLbPerDay` | `dailyMilkKg` (`dairy-operations.ts:61`) | Yes |
| `milkSccDiscountFactor` | `livestock-depth.ts` only | Legacy helper, not settlement path |
| `dairyDryOffDue`, `milkAndBlock` | `livestock-tick.ts:711`, `livestock-tick-helpers.ts:512`, sales/collect | Yes |
| `saleBlockedReason` | none (name absent) | Stale name; `milkAndBlock.blockReason` is the live equivalent |
| `advanceHerdForTick`, `advanceHerdDetail`, `advanceHerdDisease`, `recordTreatment`, `withdrawalTicksRemaining` | tick and tools | Yes |
| `cullClassForHerd`, `processorDeliveryAcceptance`, `livestockSaleGate`, `herdWelfare`, `transportWelfare` | tools/observe | Yes (cull class advisory, DC-10) |
| `CARE_TASK_SPECS`, `buildObservation`, `runTick`, `postLedgerEntry`, `scoreFarmRun`, `assertStateInvariants` | tools/engine | Yes (chore gap, DC-02) |
| `antibioticScreenPositive` path | pure helpers only | No live caller (DC-03) |
| `CALIBRATED_DISEASE_RESPONSE.dairyHpai` | none | No live caller (DC-04) |

## 6. Verdict reconciliation

- Overall **Partially functional**: the cow is a real, reachable, settled entity with a live daily and Night loop, but four High findings break advertised capabilities and the economic case is unmeasured.
- Technical support **Partially functional**; economic viability **Not verifiable** for this entity (no dairy fixed-seed driver; reference profitability is crop/layer scripted and seed-dependent).
- No Critical findings: no core-loop blocker, state-corruption path, harness crash or money mint was found by source inspection. Runtime behaviour remains unverified by design of this audit.
