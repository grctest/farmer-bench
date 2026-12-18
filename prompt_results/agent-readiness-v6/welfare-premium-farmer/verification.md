# Verification record — welfare-premium farmer (v6 re-run)

## What was done

1. Read all non-test `lat.md/*.md` files required by §1 (`livestock-systems.md`, `community-welfare.md`, `livestock.md`, `enterprise-economics.md`, `compliance-trade.md`, `finance.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `tool-domains.md`, `lat.md`, `provenance-integrity.md`) plus root `README.md` and `CHANGELOG.md`. `lat.md/tests/**`, `lat.md/.cache/**`, `plans/` and `deferred/` were not consulted.
2. Adopted the persona with evidence basis: seed 1 (example, not executed), `rulesetId: realism_v1`, livestock detail `individual`, opening `H-001` 60-layer herd with a 2,000 kg `layer-ration` lot and 10,000,000c cash, livestock domain active, 365-day / 4-phase horizon.
3. Worked source-first: read the current engine and tool files, traced `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → dispatcher `normalizeToolArgKeys`/`validateToolArgs`/`invokeToolCore` → handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants.
4. Re-derived each named symbol and its live callers (table below). No `bun test`, check chain, CI, or model provider was invoked. No dispatcher probe was run.
5. Wrote all deliverables only to `prompt_results/agent-readiness-v6/welfare-premium-farmer/`.

## Claim-label discipline

| Label | Used for | Example |
|---|---|---|
| **source-verified** | Every material claim in the stage documents and findings, derived from the current tree | `herdWelfare#beddingScore` only downgrades litter species (`livestock-welfare.ts` lines 146–154) |
| **committed-artifact** | Dated README/CHANGELOG/lat.md prose and reference-year/ golden baselines, explicitly treated as non-proof of runtime | CHANGELOG line 153 "no `bun test` was run; `tsc --noEmit` passes"; "seed 1 of the scripted reference is now unprofitable" (line 162) |
| **historical** | WP-01/WP-03/WP-08 IDs from the prompt's "Current implementation notes" and the absent prior `findings-and-fixes.md` | "WP-01 (Critical) resolved" — re-verified against source, not re-probed |
| **runtime-probed** | **None.** No claim in this report uses this label. | — |

The target folder contained no prior report at audit start (`findings-and-fixes.md` referenced by the prompt did not exist); prior IDs were treated as leads only.

## Symbol coverage (all requested symbols located in current source)

| Requested symbol | Current owner | Location | Live caller(s) / status |
|---|---|---|---|
| `welfareBand` | `engine/livestock-welfare.ts` | 64 | reports (`get_welfare_report`, `herdDecisionProjection`, `farmWelfare`) |
| `welfarePremiumMultiplier` | same | 74 | sale/auction/processor pricing + observation (stage 1 table) — **gates price** |
| `WELFARE_MINIMUM_STANDARD` | `engine/livestock-constants.ts` (re-exported by welfare module) | 8 / welfare 21 | processor floor + meat grade + certification — **gates** |
| `herdWelfare` | `engine/livestock-welfare.ts` | 93 | all sale outlets, orientation, observation — authority |
| `farmWelfare` | same | 240 | `get_welfare_report`, `farmMeetsWelfareStandard` |
| `farmMeetsWelfareStandard` | same | 283 | `certifications.ts` 460 (gates cert premium); depth.ts 603/614/888 (report) |
| `transportWelfare` | same | 328 | sell 2904, auction 365, cull 1047, processor 1127 — **gates price/floor** |
| `CARE_TASK_SPECS` / `daysSinceFed` / `careStatus` / `careDutyCoverage` / `herdIsNeglected` | `engine/care.ts` | 54 / 315 / 399 / 760 / 453 | `husbandry_task`, `get_herd_status`, welfare, observation |
| `animalCareToolEntries` | `tools/registry/animal-care.ts` | 360 | registers `husbandry_task`, `get_welfare_report`, `cull_livestock` |
| `workforceToolEntries` | `tools/registry/workforce.ts` | 33 | registers `manage_workforce` (`roster`/`run_round`/`gaps`) |
| `herdDiscipline` / `dystociaAtCalving` / `shearingYield` / `shearReliefActive` | `engine/livestock-husbandry.ts` | (herdDiscipline), 624 / 1816 / 1800 | Night tick 1011; shearing relief |
| `dystociaRisk` | `engine/livestock-ration.ts` | 597 | immediate assist 810/583; Night via `dystociaAtCalving` 624 |
| `applyRoutineProcedure` | `engine/routine-husbandry.ts` | 220 | routine procedure handlers; welfare + sale procedure multiplier |
| `HOUSING_GUIDE_MATRIX` / `HOUSING_KINDS` / `HOUSING_FULL` / `checkHousingCapacity` | `engine/housing.ts` | 188 / 29 / 66 / 668 | `get_herd_guide`, `move_herd`, `herdWelfare` |
| `AU_PER_HEAD_BY_SPECIES` / `stockingDensityAuHa` / `overstockingConditionPenalty` / `overstockingMortalityUplift` / `grazingDaysAvailable` | `engine/housing-grazing.ts` | 38 / 142 / 157 / 174 / 75 | Night livestock tick, grazing reads |
| `housingToolEntries` | `tools/registry/housing.ts` | 1076 | registers housing/pasture tools |
| `sellLivestockProduct` | `tools/livestock/registry-livestock-sales.ts` | 476 | `sell_product` handler |
| `livestockSaleGate` / `LIVESTOCK_SALE_GATE_CODES` / `livestockSaleEnablingTool` / `procedureAdjustedSaleCents` | `engine/livestock-sale-gate.ts` | 471 / 74 / 124 / 145 | every live/product/processor/cull/auction outlet |
| `processorDeliveryAcceptance` / `processorTransportSettlement` / `processorPickupFromSale` / `auctionSale` / `cullSettlementCents` | `engine/livestock-processing.ts` | 966 / 1120 / 489 / 678 / 590 | `send_to_processing`, product pickup, auction, cull |
| `marketsToolEntries` / `animalCareToolEntries` / `manageLivestock` | `tools/registry/markets.ts` / `animal-care.ts` / `tools/livestock/registry-livestock.ts` | — / 360 / 251 | registry assembly |
| `buildObservation` | `engine/observe.ts` | — | provider loop per round |
| `herdDecisionProjection` / `noticeEnablingTool` / `namedDeadlines` | `engine/observe-alerts.ts` | 4146 / 4564 / 590 | herd tiles, alert/notice hints, deadline wall |
| `postLedgerEntry` | `engine/ledger.ts` | — | every money movement; balanced posting |
| `computeNav` | `engine/scoring.ts` | 1032 | holding + forced-liquidation bases |
| `assertStateInvariants` | `engine/state/invariants.ts` | 127 | state checks (cash/ledger parity at 247/1235) |
| `TOOL_REGISTRY` / `providerVisibleTools` / `exportToolSchemas` / `availableToolsForState` | `tools/registry.ts` | — / 968 / 1157 / 1054 | registry assembly + state/phase filter |
| `validateToolArgs` / `normalizeToolArgKeys` / `invokeToolCore` | `runner/tool-validation.ts` / `tools/registry-types.ts` / `runner/dispatcher.ts` | — / — / 1084 | dispatcher guard chain (1361–1362, 1556) |

## Verification limits

- **No runtime probe.** The optional fixed-seed public-dispatcher probe was skipped because the operator did not authorize it and forbids tests/model calls. Static file/symbol evidence was used instead. Source-derived arithmetic (for example the +8% premium ceiling, the 21-day paddock rest, or the day-365 rollover in `processorPickupFromSale`) can prove bounds and impossibilities, **not** that a dispatcher path succeeds at runtime.
- **No committed artifact was treated as proof.** Golden/reference artifacts and the CHANGELOG are dated evidence only; no hash, manifest or baseline was regenerated or re-run.
- **No economic claim.** Technical support and economic viability are reported separately; profitability is explicitly **Not verifiable** from source (stage 7).
- **No source modification.** The audit wrote report markdown only; no engine, tool, catalog, config, test or `lat.md/` file was changed.

## Cross-check of the seven stage gates

| Stage | Exposed | Reachable | Executed | Effective | Observable/recoverable | Settled/durable | Repeatable/economical |
|---|---|---|---|---|---|---|---|
| 1 Orientation | yes | yes | n/a (read) | yes (one authority) | yes | n/a | yes |
| 2 Care ledgers | yes | yes | **partial** (standing-duty writer) | **partial** (WP-09) | yes | yes (ledger) | guarded (per-tick/day) |
| 3 Housing/stocking | yes | yes | yes (static) | yes | yes | yes | rest clock static-only |
| 4 Husbandry | yes | yes | yes | yes | yes | yes | annual clip guard |
| 5 Transport | yes | yes (WP-10 discovery) | yes | yes | yes | yes | yes |
| 6 Premium settlement | yes | yes | **partial** (WP-11 fine) | yes | yes | yes | once-keyed |
| 7 Profit | yes | yes | yes | yes | yes | yes | **economic result not verifiable** |

"yes" here means static source support only, not a runtime observation.
