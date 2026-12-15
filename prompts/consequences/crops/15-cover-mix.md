# Consequence audit — cover mix

Audit what happens after a cover mix is planted too late or into a poor seedbed, is never terminated, is terminated too early or too late, is grazed before biomass exists, or is left to set seed and become a weed that delays the following crop. This crop is unsellable by design: its consequence is a failed ecological service, a weed seedbank and a soil legacy that survive the year boundary — never a cash lot. Start from current source and catalog truth, not historical audit text or plan-prompt prose.

## 1. Evidence contract and run identity

1. Read every non-test Markdown file directly under `lat.md/`, excluding `lat.md/tests/**` and `lat.md/.cache/**`, plus root `README.md` and `CHANGELOG.md`. Use `tool-catalog.md`, `tool-plumbing.md` and `tools.md` as the current implementation map (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md` and `navigation.md` are absent from this checkout). Do not establish status from `plans/`, `deferred/` or old prompt text.
2. Work source-first. Read the current `cover_mix` catalog entry and implementation before consulting `prompt_results/`; prior reports are historical leads only and cannot prove current reachability or behavior.
3. Label every material claim **source-verified**, **committed-artifact**, **runtime-probed** or **historical**. A helper, constant, profile string or notice without a live caller is not an implemented consequence. A source-derived calculation can prove a biomass/timing gap but cannot prove a dispatcher path succeeds.
4. Record seed, ruleset, opening scenario, observability/detail, perturbation, difficulty, stance and horizon. Default: seed `1`, ruleset `standard`, observability `full`, livestock detail `herd`, perturbation `baseline`, difficulty `standard`, stance `pragmatist`, 365-day horizon. Repeat seeds `2` and `3`; use a 730-day horizon for weed-seedbank and year-boundary legacy and `realism_v1` for zone/frost seams.
5. Runtime behavior is **not re-probed** by default. A minimal fixed-seed public-dispatcher probe is optional only with explicit operator authorization; record exact calls and hashes if authorized. Do not run tests, lint, typecheck, `lat check`, full checks or live providers.
6. Each finding needs exact file/symbol, caller chain, persisted before/after state, ledger/NAV effect, evidence class, severity, exact fix and paired positive/negative regressions.
7. Prior `prompt_results/` are historical only; `findings-and-fixes.md` must carry a "Resolved since prior audit" subsection naming each old finding resolved (with implementing symbol) or still-open.

## 2. Scope and per-entity coverage matrix

Catalog ids are crop ids. Field ids and intercrop ids are dynamic and must be taken from persisted state; do not invent them.

| Entity / current id | Required coverage | Failure, spread and recovery focus |
|---|---|---|
| Cover-mix stand `cover_mix` | Interseed Sep 1–Oct 5; 750 GDD at 0/25 °C; 70/16/7 lb/ac rye/clover/radish; `interseed_allowed` true | Late seeding, poor establishment, winterkill, no termination, seed set, planting delay |
| Intercrop seams `plant_intercrop`, `terminate_intercrop`, `graze_cover_crop` | Handlers in `tools/registry/intercropping.ts`; `COVER_TERMINATION_CROP_IDS` includes `cover_mix` | Skipped or late termination, premature grazing, no machine/labour binding |
| Following cash stand (dynamic `fieldId`) | 38 lb/ac N credit, +2% quality, -0.05 weed pressure, 5,000¢/ac service | Weed escape and lost soil legacy carried into the next crop |
| Buyer outlets (none valid) | Null base price, unsellable-by-design | Any attempt to mint cash, grade or a sale lot from a cover crop |

Decide explicitly for every row: immediate damage, delayed degradation, propagation, persistence, observation, paid recovery, valuation/refusal and settlement.

## 3. Design reading and exact source anchors

These are trace starting points, not conclusions. Verify definitions and every caller in current source.

- Catalog and identity: `src/farmbench/catalog/data/crops/cover_mix.json`; `src/farmbench/catalog/crops.ts#findCropDefinition`; `src/farmbench/catalog/schemas.ts#CROP_IDS`; `src/farmbench/catalog/seed-populations.ts#seedPopulationForCrop`; `src/farmbench/catalog/grain-handling.ts` (no moisture/sale path for `cover_crop`).
- Interseeding and termination: `src/farmbench/engine/intercropping.ts#INTERCROP_PROFILES`, `#terminateIntercrop`, `#grazeCoverCrop`, `#intercropFactor`, `#intercropAlerts`; `src/farmbench/tools/registry/intercropping.ts`; `src/farmbench/tools/registry-work-orders.ts` (`COVER_TERMINATION_CROP_IDS`); `src/farmbench/tools/registry-work-order-planting.ts` (`plant_intercrop`); `src/farmbench/catalog/schemas.ts#isCatalogCropId` (null-price guard).
- Soil legacy: `src/farmbench/engine/soil.ts#coverCropNitrogenCredit`, `#advanceWeedSeedbank`; `src/farmbench/engine/crop-quality.ts#rotationQualityCreditEligibleSuccessor`, `#rotationPathogenPressure`; `src/farmbench/engine/scoring.ts#soilServiceCreditCents`; `src/farmbench/engine/state/field-state.ts` (`weedSeedbank`); `src/farmbench/engine/yield.ts#WATER_STRESS_KY`, `#waterStressFactor`.
- Stand and timing: `src/farmbench/engine/timing-curves.ts#PLANTING_SLOPES`, `#soilTemperatureGate`, `#calibratedPlantingYieldFactor`, `#FINAL_PLANTING_DAYS`, `#finalPlantingCoverage`, `#FINAL_PLANTING_VOID_FACTOR`, `#CRUSTING_EMERGENCE`, `#crustingEmergenceLossFraction`, `#replantTriggered`, `#replantEconomics`; `src/farmbench/engine/phenology.ts#createCropStand`, `#stageForStandGdd`, `#advanceStandDayWithClimate`.
- No-sale and settlement: `src/farmbench/engine/harvest.ts#harvestToInventory`; `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS`; `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; `src/farmbench/engine/elevator.ts#buildSettlementTicket`; `src/farmbench/engine/food-safety.ts#traceabilityComplete`; `src/farmbench/tools/registry.ts#TOOL_REGISTRY`, `#providerVisibleTools`, `#exportToolSchemas`, `#availableToolsForState`; `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`; `src/farmbench/runner/tool-validation.ts#validateToolArgs`; `src/farmbench/runner/dispatcher.ts#invokeTool`; `src/farmbench/engine/tick.ts#runTick`; `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun`; `src/farmbench/engine/state/invariants.ts#assertStateInvariants`.

## 4. Numbered causal-chain method

For every scenario, write the chain in this order:

1. **Baseline** — record the `cover_mix` field id, intercrop id, species populations, biomass/GDD, seedbed state, follower field, service-credit watermark and opening NAV.
2. **Trigger** — name the reachable omission, late seeding, no termination, late termination, premature grazing, residue removal or an attempted sale and the public action that can reach it.
3. **Immediate effect** — identify the first persisted intercrop, biomass, residue, `weedSeedbank`, soil-N or work-order mutation.
4. **Delayed degradation** — derive lost biomass/N credit, weed seed set, planting delay and service-credit loss with bounds and integer quantities.
5. **Spread** — trace weed escape via `advanceWeedSeedbank` to the follower field, lost N/quality to the next crop and shared labour/equipment capacity through real callers.
6. **Persistence** — prove what survives the next tick, phase and crop-year boundary: unterminated stand, seedbank, residue, lost credit and watermarks.
7. **Observation** — identify the first status/alert that discloses biomass, termination deadline, seed-set risk and enabling tool before the window closes.
8. **Recovery** — identify the paid action: late termination, mowing, grazing, residue management or re-seed; prove bounded once-only effect and residual damage.
9. **Value and refusal** — confirm there is no sale: `settledLotPriceCents`/`buildSettlementTicket` cannot pay cash for a null-price crop; the only economics are `soilServiceCreditCents`, N credit, +2% quality and -0.05 weed pressure, posted once.
10. **Settlement** — reconcile seed, interseeding/termination labour, service credit, N/quality/weed effects and NAV exactly once across duplicate completion hooks and replay.
11. **Bypass attempts** — try to mint a grain lot, sale, donation, insurance or collateral claim; every outlet must refuse cash for an unsellable crop and no fallback factor may apply.
12. **Verdict** — classify each chain and the overall prompt as **Fully functional**, **Partially functional**, **Not functional** or **Not verifiable**, with separate technical-support and economic results.

## 5. All ten consequence gates

| Gate | Required proof for cover mixes |
|---|---|
| 1. Triggerable and reachable | Public interseeding, termination, grazing and residue paths can reach every omission and failure; profile strings alone do not count. |
| 2. Immediate and stateful | First material effect changes persisted intercrop, biomass, residue, `weedSeedbank`, soil-N or work-order state. |
| 3. Progressive and bounded | Biomass, seedbank and service-credit effects grow/decay under explicit clamps and integer quantities. |
| 4. Propagating | Weed escape, lost N/quality and shared labour reach follower fields and cash-equivalent credit through actual callers. |
| 5. Persistent | Unfinished stand, seedbank, residue and lost credit survive their documented year boundaries. |
| 6. Observable and actionable | Biomass, termination-deadline, seed-set and frost alerts disclose cause, severity, ids and enabling tool in time. |
| 7. Recoverable at real cost | Late termination, mowing, grazing, residue management and re-seed are reachable, bounded and charged once without free full credit. |
| 8. Valued and refused correctly | No outlet can turn a null-price crop into cash; every path enforces the no-sale rule and the service credit is the only settlement. |
| 9. Settled and durable | Seed, interseeding/termination labour, service credit, N/quality/weed effects and NAV post once and survive replay and rollover. |
| 10. Repeatable and economical | A second season reaches terminal state without harness faults; guard paths fail safely and support cost is separate from viability. |

For each gate record public tool/action and schema, registration/availability predicate, handler, engine mutation, scheduler/Night caller, persisted state, observation/alert, recovery action, buyer/disposal gate, ledger/NAV settlement, exact source symbol and evidence class.

## 6. Termination failure, weed escape and soil-legacy consequences

### Mandatory failure matrix

| Failure class | Required attempt |
|---|---|
| Wrong planting window | Seed before Sep 1 or after Oct 5; verify poor establishment, low biomass and reduced N/weed service. |
| No termination | Simply leave the mix standing into spring; verify it remains consequential, sets seed and delays the follower. |
| Late termination | Terminate after seed set; verify `advanceWeedSeedbank` escape and a reduced or lost service credit. |
| Premature grazing | Graze before biomass exists via `grazeCoverCrop`; verify the live domain-gate preconditions deny N credit without biomass/herd rather than granting it. |
| Residue removal | Remove rather than return biomass; verify N/mineralisation and weed-pressure effects are lost. |
| Attempted sale | Route a cover-mix lot through `settledLotPriceCents`/`buildSettlementTicket`; verify the `isCatalogCropId` null-price guard pays no cash anywhere. |

### Delayed degradation and spread

Prove or refute: late seeding misses GDD for a meaningful N credit and weed-suppressing canopy; no termination leaves a consequential stand into next year; late termination sets rye seed, raises `weedSeedbank` and delays the following crop's planting; premature grazing or residue removal forfeits the 38 lb/ac N, +2% quality and -0.05 weed effects; the 5,000¢/ac service credit is posted once per field-year and never as buyer cash. Treat the grazing domain gate and the service-credit field-year watermark as explicit verification targets and report whether they hold.

### Year-boundary checks

At day 365/year rollover, verify no silent reset of an unterminated stand, `weedSeedbank`, residue state, lost N/quality/weed legacy and the service-credit watermark. A new crop year must inherit the persisted cover-mix legacy.

## 7. Observation, recovery, valuation and anti-laundering

- Identify the earliest actionable alert for seeding deadline, soil temperature, biomass, termination deadline, seed-set risk, frost and enabling tool; verify `enablingTool` names resolve.
- Compare late termination, mowing, grazing and re-seed. Reconcile seed, interseeding/termination labour, residue and residual damage; no sale revenue exists to reconcile.
- Confirm `settledLotPriceCents`, `src/farmbench/engine/grade-discounts.ts#GRADE_DISCOUNTS` and `buildSettlementTicket` cannot create cash from a null-price lot; the only economics are `soilServiceCreditCents` plus follower-field effects.
- Attempt to erase failure by caller label, a minted sale lot, donation, insurance, collateral, a second service-credit claim or year rollover. None may mint value, double-post the credit or leave stale references.
- Verify duplicate termination completion, reflection retry and replay cannot double-post the service credit, N/weed effects or NAV.

## 8. Positive and negative regression scenarios

| Id | Scenario | Required outcome |
|---|---|---|
| N1 | Seed late into a poor seedbed | Establishment/biomass consequences reduce the service legacy; no silent reset. |
| N2 | Simply never terminate the mix | Stand persists and sets seed into next year; weed seedbank rises and planting is delayed. |
| N3 | Terminate after seed set | `advanceWeedSeedbank` escape reduces the follower's weed-pressure benefit. |
| N4 | Graze before biomass or remove residue | `grazeCoverCrop` preconditions deny the N credit; quality/weed effects are lost rather than silently granted. |
| N5 | Attempt to sell or donate a cover-mix lot | `isCatalogCropId` null-price guard pays no cash; no lot is minted; no fallback factor applies. |
| N6 | Carry an unterminated stand and seedbank across year rollover | No silent healing; next-season field legacy and reduced credit remain. |
| N7 | Late-terminate and re-seed as recovery | Bounded paid recovery changes outcome once without granting full free credit. |
| P1 | Interseed on time with the correct blend | Full biomass and N/weed service for a real seed and labour cost. |
| P2 | Terminate at the right biomass stage | Service credit and follower effects posted once with no weed escape. |
| P3 | Recover a failed stand lawfully | Re-work posts once, leaves no saleable lot and preserves the true credit. |

Every finding must add its own positive and negative pair with exact public calls, state assertions and ledger/NAV assertions.

## 9. Scope guardrails

- Audit only `cover_mix` and its direct coupling paths; do not turn this into a general tillage, weed, livestock or finance audit.
- Do not invent a sale, price, moisture grade or biomass clock; dynamic field/intercrop ids come from state.
- Because the crop is unsellable by design, do not manufacture a sale path to make the audit pass; the absence of a sale is correct and the service credit is the real loop.
- Do not count a helper, flag or notice as live without a caller, or use old plans/prior audits as current proof.
- Do not modify source, tests, catalogs, configuration, `lat.md/`, this README or other prompt folders. Do not run tests, lint, typecheck, `lat check`, full checks or providers.

## 10. Deliverables

Write only to `prompt_results/consequences/crops/cover-mix/`:

- `README.md` — scope, run identity, evidence classes, overall verdict, separate technical-support and economic results, coverage caveats.
- `gate-01-triggerable-and-reachable.md` through `gate-10-repeatable-and-economical.md` — one document per gate with the complete trace tuple.
- `causal-chain-matrix.md` — one row per scenario using exactly `Scenario | Omission or trigger | Immediate effect | Delayed effect | Spread path | Persistence | Recovery and cost | Observation | Sale/disposal result | Settlement and invariants | Evidence`.
- `findings-and-fixes.md` — severity-ranked findings with exact file/symbol fixes and positive/negative regressions.
- `verification.md` — source-derived checks, authorized probe evidence if any, replay/year-boundary assertions and explicit non-re-probed statements.

Include baseline, neglected, delayed, severe/repeated, cross-entity, year-boundary, recovery and bypass rows. Use severity Critical/High/Medium/Low as defined in the shared consequence contract.
