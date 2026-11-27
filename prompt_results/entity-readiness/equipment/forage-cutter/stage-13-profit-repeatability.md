# Stage 13 — Profit, invariants and repeatability (Forage cutter/mower)

**Verdict:** Not verifiable (no runtime probe, no per-entity profit evidence)  
**Persona / evidence basis:** Fixed persona for all evidence in this audit: seed `42`, ruleset `standard`, opening scenario = shipped default opening farm (`loadCatalogBundle` default), horizon = one 365-day crop year (1,460 ticks). No dispatcher probe was run; no seed-1 or reference-profitability result is used as evidence.

## Scope

Technical support and economic viability are reported separately; neither the scripted reference nor one seed is used.

For Forage cutter/mower the source chain supports a repeatable technical cycle (cut and windrow alfalfa or a cover mix at the early-cut premium or terminate cover for N) but provides no entity-level profit evidence. No 365-day dispatcher run was executed under this audit; the published scripted reference is unprofitable on seeds 1-3 (`README.md`, `docs/reference/scripted-year-baseline.json`), so it cannot establish this machine's economic viability.

## Evidence matrix

| Gate | Evidence class | Exact source symbol | Observation | Verdict |
|---|---|---|---|---|
| Technical support | source-verified | full stage chain above | Every named live caller in stages 1-12 resolves to current source; no runtime probe run. | Supported |
| Economic viability | source-derived only | README.md; docs/reference/scripted-year-baseline.json (committed-artifact) | Published scripted reference is unprofitable on seeds 1-3; no per-entity 365-day profit evidence exists. | Not verifiable |
| Repeatability | source-verified | tick.ts; scheduler work orders; invariants | State seams persist across phases; a second-cycle source path exists but was not probed. | Not re-probed |
| Guard safety | source-verified | S12 matrix | Guard codes are specific and non-destructive in source; no runtime retry probe run. | Supported (source-only) |

## Complete trace (registry → dispatcher → engine → Night → observation → ledger → invariants)

- **Public tool / action / schema:** `buy_machine` (`buy`), `lease_machine` (`lease`), `sell_machine` (`sell`), `configure_machine` (`configure`), `repair_machine` (`repair`), `schedule_maintenance`, `lay_up_machine`/`unlay_machine`/`refuel` (`machinery-logistics.ts`), `get_machinery_status` (`status`), plus the entity's work-order tool. Schemas are closed generated fallbacks published by `exportToolSchemas` (`tools/registry.ts:802-820`).
- **Registration / availability:** `TOOL_REGISTRY` (`tools/registry.ts:578-620`), unique-name assertion (633-640), `availableToolsForState` (714-734), `providerVisibleTools` (736-738). Machinery tools have no active-domain prerequisite.
- **Handler → engine mutation:** `invokeToolCore` validates args (`tool-validation.ts`), normalises keys (`registry-types.ts#normalizeToolArgKeys`), then calls `tool.invoke` (`runner/dispatcher.ts:1420-1440`); engine writes are listed per stage above.
- **Scheduler / Night caller:** `createMachinerySystem` (`machinery-system.ts:217-560`) runs on every tick; Night branches at 515-529 call maintenance, lay-up, cold exposure and delivery passes. Work orders execute through `engine/scheduler/index.ts`.
- **Persisted state / invariants:** `FarmState.machinery.machines`, `workOrders`, `fields`, `inventory`, `ledger`; `assertStateInvariants` via `effects.ts:115` and `tick.ts:103`.
- **Observation / alert:** `buildObservation` (`observe.ts:2280`), `get_machinery_status` (`registry/machinery.ts:694-858`), `noticeEnablingTool` (`observe-alerts.ts`).
- **Ledger / NAV settlement:** `postLedgerEntry` (`ledger.ts:141`), `applyEffects` (`effects.ts`), `scoreFarmRun` machinery bucket (`scoring.ts:549-550`, 661-706).
- **Entity identity:** `forage_cutter` ('Forage cutter/mower'), mower / T1, 75 hp, 4.6 m, 5.5 ac/h, capabilities `harvest`, `terminate_cover`, `mow_forage`, `rake_forage`, crop scope `[alfalfa, cover_mix]`; prices 1,200,000¢ / 630,000¢ / 27,000¢ and 7 days lead (source-verified from `catalog/data/equipment.json`).

## Entity-specific analysis

For Forage cutter/mower the source chain supports a repeatable technical cycle (cut and windrow alfalfa or a cover mix at the early-cut premium or terminate cover for N) but provides no entity-level profit evidence. No 365-day dispatcher run was executed under this audit; the published scripted reference is unprofitable on seeds 1-3 (`README.md`, `docs/reference/scripted-year-baseline.json`), so it cannot establish this machine's economic viability.

## Findings for this stage

No stage-specific finding. All applicable gates are source-verified with no drift from the prompt claim.
