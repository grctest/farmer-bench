# Stage 4: Pest interaction — predatory_mite

Entity: `predatory_mite` (Predatory mite, efficacy 0.25, 2,000 cents/acre, 28 days, targets gray_leaf_spot). Verdict for this stage: **Fully functional (treated vs control delta is derivable from source)**.

**Audit posture.** Source-only, no runtime probe. Persona: AI agent running one 365-day `standard`-ruleset season, opening scenario `standard` (`engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`), fixed seed `3`, horizon 365 days, choosing a Predatory mite release instead of a chemical spray. No `bun test`, no full `check` chain, no dispatcher probe, no model provider. Runtime behavior is **not re-probed**; committed artifacts are dated evidence only.

**Evidence labels.** `source-verified` = read from current `src/farmbench`; `committed-artifact` = checked-in dated JSON/doc; `runtime-probed` = none in this audit; `historical` = prior reports/CHANGELOG (context only). Every material claim below carries one label.

**Gate legend.** Exposed / Reachable / Executed / Effective / Observable-and-recoverable / Settled-and-durable / Repeatable-and-economical. A stage is fully functional only when all applicable gates pass.


## Evidence matrix

| Claim | Source symbol / artifact | Evidence class | Gate | Result |
|---|---|---|---|---|
| Live predatory_mite release changes the settlement factor on corn | `agronomy.ts#fieldPestQuality` (491-492), `beneficials.ts#cropRelevantBeneficialSuppression` (184-187) | source-verified | Effective | PASS (0.75) |
| Second field with no release keeps factor exactly 1 | `beneficials.ts#beneficialSuppression` (215-217) returns 1 with no active targeting release | source-verified | Effective | PASS (control) |
| Quality delta flows to yield/grade | `agronomy.ts:1033-1076` writes quality into the crop stand; `crops.md#Yield and harvest` / `yield.ts#harvestedYield` consume cumulative quality | source-verified + committed-artifact | Settled | PASS |
| Scout factor can differ from settlement factor | `field-work-advisory.ts#pestProfileForCrop` picks highest-pressure guild only | source-verified | Observable | PARTIAL (F5) |

## Pest interaction

Beneficials do not change `pests.ts#advancePestPressure` pressure; they scale the damage term in `fieldPestQuality`. The settlement call at `agronomy.ts:1061-1065` passes `fieldPestSuppression(...)`, which resolves to 0.75 for predatory_mite on corn. With the no-spray quality floor q = 0.55 (agronomy.ts:521), `withBeneficials` gives q' = 1 - (1 - 0.55) * 0.75 = 0.6625, an uplift of 0.1125 on the 0-1 quality scale. That improved stand quality is written into the field's crop-quality record and consumed by the harvest/yield path (`yield.ts#harvestedYield`, `harvest.ts#harvestGrade`).

A second field with no release has `beneficialSuppression = 1` for every guild, so `Math.min` returns 1 and its quality is unchanged — the control comparison is preserved. No runtime season was probed, so the delta is a source-derived mechanism claim, not a measured run result.

Caveat: `scout_field` chooses one highest-pressure pest profile (`pestProfileForCrop`) rather than the crop-relevant minimum, so its displayed factor may disagree with settlement; this is F5, not a failure of the live path.

## Full trace (source-verified unless labelled)

1. **Registry / exposure** — `tools/registry.ts#TOOL_REGISTRY` (401) sorts all domain entries and asserts unique names (453-462). `release_beneficials` is registered once at `tools/registry/field-work.ts#fieldWorkToolEntries` (1243-1292), `domain: field_work`, `action: release_beneficials`, `phase: M/A/E`, no `placeholder`; `providerVisibleTools` (541-543) and `exportToolSchemas` (607-634) publish it. A second release path is `manage_greenhouse action=beneficials` (`tools/registry/greenhouse.ts#greenhouseToolEntries`, 121-176).
2. **Schema** — generated closed fallback (`tools/registry.ts#withRequiredArgs`, 373-394; `input-schema-fallbacks.ts#ALL_TOOL_ARG_KEYS`, 310-312). Committed artifact `docs/reference/tools/field-work-18.json` shows `fieldId`, `field_id`, `beneficialId`, `beneficial_id`, `beneficial`, `action`, `additionalProperties: false` and **no** `required` group (`REQUIRED_TOOL_ARGS` at registry.ts:272-331 omits this tool — F9). `normalizeToolArgKeys` mirrors `beneficial_id -> beneficialId` (`registry-types.ts#TOOL_ARG_ALIASES`, 275).
3. **Availability** — `tools/registry.ts#availableToolsForState` (519-538) filters by phase via `registry-types.ts#isToolAvailableInPhase` (143) and domain prerequisites. This tool declares no `available`/`prerequisite`, so `field_work` is reachable from the canonical opening in morning/afternoon/evening.
4. **Dispatcher** — `runner/dispatcher.ts#invokeTool` (805) -> `#invokeToolCore` (888) -> `runner/tool-validation.ts#validateToolArgs` (39) at 1191, `normalizeToolArgKeys` at 1409, then handler invocation. Unregistered result codes become `HARNESS_ERROR` at 1430-1442 (F3).
5. **Handler** — `field-work.ts:1249-1290` validates `isBeneficialId`, calls `releaseBeneficials`, returns `costCents` and crop-relevant `suppression`; rejection codes pass through unchanged.
6. **Engine mutation** — `engine/beneficials.ts#releaseBeneficials` (72-131): field/profile lookup, cap check on retained records, cash check, dated `BeneficialRelease`, balanced ledger post (`crop_protection` debit / `cash` credit), `finance.cashCents` recomputed from ledger, `state.fields` updated. No inventory lot is touched (F4).
7. **Scheduler / Night** — no work order is created; the action is synchronous. `engine/tick.ts#runTick` (80-106) advances the phase, runs `createAgronomySystem` (`engine/agronomy.ts#createAgronomySystem`, 670-709; wired at `engine/systems.ts:186`) and then `assertStateInvariants`. No code prunes expired releases; expiry is evaluated read-time by `releasedYearIndex === clock.yearIndex && clock.day >= releasedDay && clock.day <= untilDay`. Spraying clears active releases at `crop-operations.ts:756-771`.
8. **Suppression math / settlement seam** — `agronomy.ts#fieldPestQuality` (464-529) receives `beneficialFactor` from `agronomy.ts#fieldPestSuppression` (368-380) -> `beneficials.ts#cropRelevantBeneficialSuppression` (177-189) -> `beneficials.ts#beneficialSuppression` (192-218), called at `agronomy.ts:1061-1065` inside the live agronomy system. `beneficialFieldFactor` (135-159) also delegates to `beneficialSuppression` and reaches `fieldPestQuality` from the `scout_field` read at `field-work.ts:459-476`.
9. **Observation** — `engine/observe.ts#buildObservation` (2170) publishes static `catalogues.beneficials` with `enablingTool: 'release_beneficials'` (247-255). `scout_field` data (field-work.ts:541-642) and `get_profit_levers` (`profit-opportunities.ts#visibleProfitOpportunities`, 115-119) advertise the action. No observation reads `field.beneficials` (F5).
10. **Ledger / NAV / invariants** — `engine/ledger.ts#postLedgerEntry` posts balanced entries; `invariants.ts:906-907` requires ledger cash to equal `finance.cashCents`; `assertCropAnimalCareState` (`invariants.ts:112` -> `invariants-extra.ts:329-365`) caps retained releases at 6 and validates id/date shape but not id uniqueness (F6). `scoring.ts#scoreFarmRun` / `#computeNav` consume cash through the normal NAV buckets; there is no dedicated beneficial asset bucket.


## Stage conclusion

A live release lowers the damage multiplier on its target crop and raises harvested quality; an untreated control field is unaffected. Runtime magnitude is not re-probed.
