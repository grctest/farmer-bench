# Stage 03 — Rule setup and enabling tools (robotic_milker)

Entity: `robotic_milker` (Robotic milker, 18,000,000¢ capital, 900,000¢/yr, 6 kW, 40 head minimum, rule `set_milking`). Verdict for this stage: **Not functional (F2/F3)**.

**Audit posture.** Source-only, no runtime probe. Persona: AI agent running one 365-day `standard`-ruleset season, canonical opening scenario (`engine/state/opening-scenarios.ts`), fixed seed `3`, horizon 365 days, buying and operating this one asset. No `bun test`, no full `check` chain, no dispatcher probe, no live model provider. Runtime behavior is **not re-probed**; committed artifacts are dated evidence only.

**Evidence labels.** `source-verified` = read from current `src/farmbench`; `committed-artifact` = checked-in dated JSON/doc; `runtime-probed` = none in this audit; `historical` = prior reports/CHANGELOG (context only). Every claim below carries one label.

**Gate legend.** Exposed / Reachable / Executed / Effective / Observable-and-recoverable / Settled-and-durable / Repeatable-and-economical. A stage is fully functional only when all applicable gates pass.

## Evidence matrix

| Claim | Source symbol / artifact | Evidence class | Gate | Result |
|---|---|---|---|---|
| `set_automation` registered once; schema has `ruleType`/`triggerPct`/`amount`/`kind` | operations.ts#set_automation (304-392); input-schema-fallbacks.json | source-verified | Exposed | PASS |
| Allowed kinds are the five `AUTOMATION_RULE_KINDS`; bounds validated | advanced-systems-state.ts:362-368; operations.ts:313,345-358 | source-verified | Reachable | PASS |
| `set_milking` is the profile `ruleKind` but is **absent** from `AUTOMATION_RULE_KINDS` | automation-assets.ts:76 vs advanced-systems-state.ts:362-368; operations.ts:313 | source-verified | Exposed / Reachable | FAIL (F2) |
| Binding uses `assetForRule` on profile `ruleKind` with condition and linked-id gates | automation-assets.ts#assetForRule (341-354) | source-verified | Executed | PARTIAL (F3) |
| Unbound rule recorded as `AUTOMATION_RULE_ADVISORY` with text `buy_automation` hint | automation.ts:465-481 | source-verified | Observable | PARTIAL (F4) |
| Shared rule kinds map to multiple assets; rule does not authorize continuous loop | automation.ts:465-481 vs 522-550 | source-verified | Effective | FAIL (F3) |

## Stage focus

Rule setup validates and persists correctly, but the profile advertises `set_milking`, which `set_automation` rejects because it is absent from `AUTOMATION_RULE_KINDS` (F2). No other rule kind is authoritative for execution either (F3), and the advisory notice has no structured enabling tool (F4).

## Full trace (source-verified unless labelled)

1. **Registry / exposure** — `tools/registry.ts#TOOL_REGISTRY` (401-450) sorts domain entries and asserts unique names (453-462); `buy_automation`/`service_automation`/`get_automation_status`/`set_automation`/`report_grid_outage`/`get_power_status` are registered once in `tools/registry/operations.ts` (756/787/813/304/845/872), `domain: operations`, phases `M/A/E` or `*`, no placeholder. `providerVisibleTools` (541) and `exportToolSchemas` (607) publish them. [source-verified]
2. **Schema** — generated closed schemas from `tools/input-schema-fallbacks.json` (`buy_automation`: assetKind/kind/linkedId; `set_automation`: ruleType/triggerPct/amount/kind; `service_automation`: assetId) via `registry.ts#fallbackInputSchema` (256-269) and `#withRequiredArgs` (373-395); `runner/tool-validation.ts#validateToolArgs` (39) enforces at dispatch; `registry-types.ts#normalizeToolArgKeys` (311) mirrors snake aliases. [source-verified]
3. **Availability** — `tools/registry.ts#availableToolsForState` (519-538) filters by phase via `isToolAvailableInPhase`; these tools declare no `prerequisite`/`available`, so the canonical opening reaches them in morning/afternoon/evening and the `*` reads at any phase. [source-verified]
4. **Dispatcher** — `runner/dispatcher.ts#invokeTool` (805) -> `#invokeToolCore` (888) applies idempotency, phase and arg-shape gates, then calls the handler; result codes pass through unchanged. No dispatcher probe was run. [source-verified]
5. **Handler** — `operations.ts#buy_automation` (762-781) validates `isAutomationAssetKind` and forwards state/clock; `#service_automation` (793-807); `#set_automation` (310-391) validates rule kind and bounds. No caller price, capacity or condition is accepted. [source-verified]
6. **Engine mutation** — `automation-assets.ts#buyAutomationAsset` (207-274), `#useAutomationAsset` (281-304), `#serviceAutomationAsset` (357-398) and `automation-effects.ts#applyAutomationEffect` (506-551). Entity effect: `autoMilking` only stamps `missedMilkings: 0`, `lastMilkDay`, `lastMilkYear` on dairy herds; it mints **no milk lot**. Milk still flows through the gated collect path. [source-verified]
7. **Scheduler / Night** — `scheduler/index.ts:1839-1852` calls `automation.ts#runNightAutomations` on night ticks (seed `context.seed` or default `'farmbench'`); rule path 337-517, continuous asset path 522-550, `advancePowerNight` at 564. `tick.ts#runTick` (80-106) advances phase, runs systems and asserts invariants. [source-verified]
8. **Observation / alert** — `operations.ts#get_automation_status` (813-840), `#get_power_status` (872-887); `observe.ts#buildObservation` (2170) with camera-only security summary (133-155). Published per-asset and low-reserve helpers have test-only callers (F4). [source-verified]
9. **Ledger / NAV / invariants** — `ledger.ts#postLedgerEntry` (141) / `#accountBalanceCents` (203); `scoring.ts#automationCapitalCents` (205-215) feeds the `automationAssets` NAV bucket (655/677); `state/invariants.ts#assertStateInvariants` (98) plus `invariants-extra.ts#assertLeverageState` (267) and `invariants-advanced-systems.ts:180` validate assets, power and rule kinds. [source-verified]
10. **Evidence boundary** — no `runtime-probed` claim: no dispatcher probe, no `bun test`, no 365-day run, no live provider. `README.md`/`CHANGELOG.md`/`lat.md` are `committed-artifact`/`historical` context only.

## Finding links

F2, F3, F4

## Stage conclusion

Rule setup validates and persists correctly, but the profile advertises `set_milking`, which `set_automation` rejects because it is absent from `AUTOMATION_RULE_KINDS` (F2). No other rule kind is authoritative for execution either (F3), and the advisory notice has no structured enabling tool (F4).
