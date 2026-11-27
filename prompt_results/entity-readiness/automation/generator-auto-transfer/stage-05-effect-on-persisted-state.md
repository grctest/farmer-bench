# Stage 05 — Effect on persisted state (generator_auto_transfer)

Entity: `generator_auto_transfer` (Generator auto-transfer, 2,800,000¢ capital, 160,000¢/yr, 0 kW, 0 acres minimum, rule `security`). Verdict for this stage: **Partially functional (notice-only, honest — F10)**.

**Audit posture.** Source-only, no runtime probe. Persona: AI agent running one 365-day `standard`-ruleset season, canonical opening scenario (`engine/state/opening-scenarios.ts`), fixed seed `3`, horizon 365 days, buying and operating this one asset. No `bun test`, no full `check` chain, no dispatcher probe, no live model provider. Runtime behavior is **not re-probed**; committed artifacts are dated evidence only.

**Evidence labels.** `source-verified` = read from current `src/farmbench`; `committed-artifact` = checked-in dated JSON/doc; `runtime-probed` = none in this audit; `historical` = prior reports/CHANGELOG (context only). Every claim below carries one label.

**Gate legend.** Exposed / Reachable / Executed / Effective / Observable-and-recoverable / Settled-and-durable / Repeatable-and-economical. A stage is fully functional only when all applicable gates pass.

## Evidence matrix

| Claim | Source symbol / artifact | Evidence class | Gate | Result |
|---|---|---|---|---|
| `applyAutomationEffect` has one branch per asset kind | automation-effects.ts#applyAutomationEffect (506-551) | source-verified | Executed | PASS |
| Notice-only: `applyAutomationEffect` returns `{state, notes:[AUTOMATION_GENERATOR_READY]}` with **no state mutation**. The real seam is `buyAutomationAsset` calling `installGenerator(20 kW, 200 L)` **at purchase**, not in the Night effect. `advancePowerNight` burns `GENERATOR_BURN_L_PER_KW_NIGHT = 0.05` L/kW-night (whole-litre floor) and posts fuel cost. | automation-effects.ts:537-547; automation-assets.ts:265-272; power-system.ts#installGenerator:290 | source-verified | Effective | PASS (qualification noted) |
| Idempotency by fixed lot id / no-op codes where applicable | automation.ts#NO_OP_EFFECT_CODES (50-54); automation-effects.ts:148-151 | source-verified | Settled | PASS |
| Notice-only effect does not mutate state; wear still charged | automation-effects.ts:527-547; automation.ts:128-135 | source-verified | Effective | PARTIAL |
| Labour savings from the effect are never posted | automation.ts:515; capacity.ts#capacityResourcesForState | source-verified | Effective | FAIL (F1) |

## Stage focus

Night effect is honestly notice-only; real generation is installed at purchase, not at Night (F10).

## Full trace (source-verified unless labelled)

1. **Registry / exposure** — `tools/registry.ts#TOOL_REGISTRY` (401-450) sorts domain entries and asserts unique names (453-462); `buy_automation`/`service_automation`/`get_automation_status`/`set_automation`/`report_grid_outage`/`get_power_status` are registered once in `tools/registry/operations.ts` (756/787/813/304/845/872), `domain: operations`, phases `M/A/E` or `*`, no placeholder. `providerVisibleTools` (541) and `exportToolSchemas` (607) publish them. [source-verified]
2. **Schema** — generated closed schemas from `tools/input-schema-fallbacks.json` (`buy_automation`: assetKind/kind/linkedId; `set_automation`: ruleType/triggerPct/amount/kind; `service_automation`: assetId) via `registry.ts#fallbackInputSchema` (256-269) and `#withRequiredArgs` (373-395); `runner/tool-validation.ts#validateToolArgs` (39) enforces at dispatch; `registry-types.ts#normalizeToolArgKeys` (311) mirrors snake aliases. [source-verified]
3. **Availability** — `tools/registry.ts#availableToolsForState` (519-538) filters by phase via `isToolAvailableInPhase`; these tools declare no `prerequisite`/`available`, so the canonical opening reaches them in morning/afternoon/evening and the `*` reads at any phase. [source-verified]
4. **Dispatcher** — `runner/dispatcher.ts#invokeTool` (805) -> `#invokeToolCore` (888) applies idempotency, phase and arg-shape gates, then calls the handler; result codes pass through unchanged. No dispatcher probe was run. [source-verified]
5. **Handler** — `operations.ts#buy_automation` (762-781) validates `isAutomationAssetKind` and forwards state/clock; `#service_automation` (793-807); `#set_automation` (310-391) validates rule kind and bounds. No caller price, capacity or condition is accepted. [source-verified]
6. **Engine mutation** — `automation-assets.ts#buyAutomationAsset` (207-274), `#useAutomationAsset` (281-304), `#serviceAutomationAsset` (357-398) and `automation-effects.ts#applyAutomationEffect` (506-551). Entity effect: Notice-only: `applyAutomationEffect` returns `{state, notes:[AUTOMATION_GENERATOR_READY]}` with **no state mutation**. The real seam is `buyAutomationAsset` calling `installGenerator(20 kW, 200 L)` **at purchase**, not in the Night effect. `advancePowerNight` burns `GENERATOR_BURN_L_PER_KW_NIGHT = 0.05` L/kW-night (whole-litre floor) and posts fuel cost. [source-verified]
7. **Scheduler / Night** — `scheduler/index.ts:1839-1852` calls `automation.ts#runNightAutomations` on night ticks (seed `context.seed` or default `'farmbench'`); rule path 337-517, continuous asset path 522-550, `advancePowerNight` at 564. `tick.ts#runTick` (80-106) advances phase, runs systems and asserts invariants. [source-verified]
8. **Observation / alert** — `operations.ts#get_automation_status` (813-840), `#get_power_status` (872-887); `observe.ts#buildObservation` (2170) with camera-only security summary (133-155). Published per-asset and low-reserve helpers have test-only callers (F4). [source-verified]
9. **Ledger / NAV / invariants** — `ledger.ts#postLedgerEntry` (141) / `#accountBalanceCents` (203); `scoring.ts#automationCapitalCents` (205-215) feeds the `automationAssets` NAV bucket (655/677); `state/invariants.ts#assertStateInvariants` (98) plus `invariants-extra.ts#assertLeverageState` (267) and `invariants-advanced-systems.ts:180` validate assets, power and rule kinds. [source-verified]
10. **Evidence boundary** — no `runtime-probed` claim: no dispatcher probe, no `bun test`, no 365-day run, no live provider. `README.md`/`CHANGELOG.md`/`lat.md` are `committed-artifact`/`historical` context only.

## Finding links

F1, F10

## Stage conclusion

Night effect is honestly notice-only; real generation is installed at purchase, not at Night (F10).
