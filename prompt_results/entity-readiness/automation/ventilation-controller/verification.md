# Verification - ventilation controller (ventilation_controller)

## Evidence classes

Every material claim in this pack carries one label:

| Class | Meaning | Used for |
|---|---|---|
| **source-verified** | Read from current `src/` in this session. | Registry entries, handlers, engine mutations, constants, gates, invariants, arithmetic on published constants. |
| **committed-artifact** | Taken from a checked-in artifact or catalog. | Catalog/opening constants (opening herd, cash, profile rows), `lat.md` documentation. |
| **runtime-probed** | Produced by an executed run or dispatcher probe. | **Nothing in this pack.** No probe was authorized or executed. |
| **historical** | An earlier audit or changelog statement, not current proof. | Prior ventilation audit artifacts (read, then replaced) and CHANGELOG statements. |

## Session setup

- Assigned prompt: `prompts/plan-prompt/automation-04-ventilation-controller.md`.
- The shared instruction file `/tmp/opencode/plan-prompt-instructions.md` referenced by the spawn message was **absent** on this machine (checked directly and with a filesystem-wide search). The assigned prompt file is self-contained, so its sections 1-6 were followed directly.
- Recorded probe parameters (not executed): seed `3`, ruleset `realism_v1`, canonical `standard` opening, horizon 365 days (730 for the second-season check).

## Corpus inspected

All non-test Markdown directly under `lat.md/` was read (including scheduler, land-water, weather, community-welfare, enterprise-economics, scoring, finance, finance-night, environmental-systems, tool-catalog, tool-domains, tool-plumbing, tools, machinery-labor, livestock, livestock-systems, simulation, architecture, design-decisions, state-model, state-seams, invariants, error-model, operator-dashboard and web-client), plus root `README.md` and `CHANGELOG.md`. `lat.md/tests/**` and `lat.md/.cache/**` were excluded. `plans/` and `deferred/` were not consulted for current status.

## Pack-specific source inspected

- `src/farmbench/engine/automation-profiles.ts`
- `src/farmbench/engine/automation-assets.ts`
- `src/farmbench/engine/automation.ts`
- `src/farmbench/engine/automation-effects.ts`
- `src/farmbench/engine/power-system.ts`
- `src/farmbench/tools/registry/operations.ts` (automation and power entries)
- `src/farmbench/tools/registry.ts` (schema assembly, validation schema, registry construction)
- `src/farmbench/tools/input-schema-fallbacks.json` / `input-schema-fallbacks.ts`
- `src/farmbench/tools/registry-types.ts` (aliases and normalization)
- `src/farmbench/runner/tool-validation.ts`
- `src/farmbench/engine/scheduler/index.ts` (Night call site)
- `src/farmbench/engine/scheduler/capacity.ts` (overhead reserve)
- `src/farmbench/engine/tick.ts`, `clock.ts`
- `src/farmbench/engine/state/advanced-systems-state.ts`
- `src/farmbench/engine/state/invariants.ts`, `invariants-extra.ts`, `invariants-advanced-systems.ts`
- `src/farmbench/engine/scoring.ts` (automation bucket, power continuity, herd condition, forced haircuts)
- `src/farmbench/engine/zone-observability.ts` (herd NAV)
- `src/farmbench/engine/livestock-welfare.ts`, `livestock.ts`, `livestock-tick.ts` (health consumers)
- `src/farmbench/engine/observe.ts`, `observe-views.ts`, `observe-alerts.ts` (observation and code map)
- `src/farmbench/engine/ledger.ts`, `tax.ts`
- `src/farmbench/engine/scenario.ts` (opening herd and cash)
- Relevant test sources read as evidence of intent only (never run): `tests/unit/engine/automation-effects-model.test.ts`, `effect-completeness.test.ts`, `enh-slice-27.test.ts`, `enh-power-continuity.test.ts`, `tool-schema-parity.test.ts`, `w3-power.test.ts`.

## Probes

**None.** No dispatcher probe, season, `bun test`, full check chain or live model provider was run. Every dynamic path is marked not re-probed. Source inspection can prove wiring and arithmetic (including impossibilities such as an argument the closed schema rejects), but it cannot prove that a seeded dispatcher path succeeds.

## Limits

- Economic conclusions are arithmetic on published constants, not a profitable seed. The 0.5 h/day capacity benefit is a proxy valued at the direct-labour rate and only realizable if the farm is capacity-bound.
- Second-season persistence is reasoned from the year-roll code, not run.
- Committed artifacts (including the prior version of this pack) are dated evidence, not proof that today's source behaves identically; every claim here was re-derived from current source. The prior pack claimed "no findings"; this audit replaces it with the source-verified findings above.
- The committed tool schema artifact `docs/reference/tools/*.json` predates the provider-surface narrowing described in `CHANGELOG.md`, so it was **not** used to settle current schemas; provider schema conclusions are derived from the current source functions (`fallbackInputSchema`, `mutationToolArgKeys`, `canonicalizeProviderSchema`, `validationSchemaFor`).

## Prior reports consulted (historical only)

After forming the findings above from source, the prior synthesis at `.audit-probe-work/synthesis/findings.json` was read for continuity of ids. It is historical evidence and was not used to establish current status. Cross-check against current source:

- **VN-F01 (Medium, thermal outcome not changed)** -> preserved as **F-VC-10 (Medium)**, re-verified in current `autoVentilation` and improved with the existing `ventilationAirflowHours` seam.
- **VN-F02 (Low, rule label)** -> preserved as **F-VC-09 (Low)** with the persisted-rule migration note.
- **VN-F03 (Low note, observation callers)** -> **refuted as a defect**: all three helpers have live production callers (stage 9).
- **NEW-01 (Low, wear without effect)** -> **no longer reproduces**: current `autoVentilation` returns the same herd/state when capped, so no wear is charged (stage 6).
- **NEW-02 (Low, advisory without structured enabling tool)** -> preserved as **F-VC-15 (Low)**.

## Notes on resolved items from the prompt

- A-F1 (`generatedKwh` in the exported power schema): **resolved** in current source - `get_power_status` declares `generatedKwh` through `schemaWithExtraArgs` and the handler validates it as a finite number >= 0.
- A-F2 (worn-out alert enabling tool): **partially resolved** - the alert row names `service_automation`, but the code map entry still names `buy_automation` (F-VC-12).
- A-F3 (no resale): **resolved** - `sellAutomationAsset` is exported and reachable through `sell_automation`; its accounting remains incomplete (F-VC-07).
- "No High or Critical finding remains verified open for this controller": **refuted for the adjacent power tool** - F-VC-01 is a High, source-verified, on `report_grid_outage`. No High or Critical was found inside the controller's own effect/wear/service path.

Back to the [pack index](README.md).
