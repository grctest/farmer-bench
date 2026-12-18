# Night-asset-effects farmer — agent-readiness audit

**Lens:** powered, serviced automation assets apply their night effect and wear **once per night**.

**Persona:** an AI agent playing a `--seed 1`-style 365-day season through the public tool surface — buying automation, binding rules, keeping power/service current, then cutting power and letting service lapse. No live model provider was used.

**Verdict: READY-WITH-GAPS.** The narrow slice works end to end: contributed capital buys real assets, Evening rules bind them, the scheduler calls `runNightAutomations` once on each Night tick, power and service gates stop execution and wear, and seven of nine asset kinds mutate real settled state. Wear is charged at most once per asset per Night. The remaining gaps are quality/auditability issues, not a dead or punitive core seam: a powered security camera still wears for a notice-only effect; wear rate is a code constant; the per-night "attempted" set is conflated with wear; repeated power refusals are noisy; and settled state has no per-asset usage counter.

**Runtime evidence:** per the operator's constraint, **no tests and no fixed-seed dispatcher/script probe were run in this pass**; runtime behaviour was **not re-probed**. Every finding is source-verified with a live-caller chain (file/symbol + caller), or is explicitly labelled as a static-only inference.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Profiles, rule assets, power, service and last-night executions are all readable before Night. |
| 2 | Asset profiles | [02-asset-profiles.md](02-asset-profiles.md) | `AUTOMATION_ASSET_PROFILES` governs capital, load, labour, repair and effect class; wear rate is not a profile field. |
| 3 | Power gate | [03-power-gate.md](03-power-gate.md) | `powerAvailable` and `automationLoadWithinBackup` refuse every rule-bound asset before effect and wear. |
| 4 | Service gate | [04-service-gate.md](04-service-gate.md) | `service_automation` restores condition to 100 with one priced posting; worn-out assets become ineligible. |
| 5 | Use | [05-use.md](05-use.md) | `useAutomationAsset` charges exactly one condition point per call; the Night loop calls it at most once per asset/Night. |
| 6 | Night effect | [06-night-effect.md](06-night-effect.md) | One `applyAutomationEffect` call per asset/Night; seven kinds write real state, two are notice-only. |
| 7 | Negative probe | [07-negative-probe.md](07-negative-probe.md) | Grid down / load over backup stops effect and wear; condition 0 stops execution; refusal notices duplicate. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | `lastAutomationNight` + condition persist to settled state; no explicit wear counter. |

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact file/symbol fixes, including a *Resolved since prior audit* subsection.

## Evidence labels

- **source-verified** — read in this checkout, with live caller chain shown.
- **committed-artifact** — documented in `lat.md` / `README.md`.
- **runtime-probed** — none in this pass (tests and dispatcher probes were forbidden).
- **historical** — prior report in this folder, used only as a lead.

## Key shared caller chain

`src/farmbench/tools/registry/operations.ts` (`buy_automation`, `set_automation`, `service_automation`, `report_grid_outage`) → `src/farmbench/engine/automation-assets.ts` / `power-system.ts` → `src/farmbench/engine/facade.ts#endPhase` → `src/farmbench/engine/tick.ts#runTick` → `src/farmbench/engine/systems.ts#createStandardSystems` (scheduler always present) → `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` (Night only) → `src/farmbench/engine/automation.ts#runNightAutomations` → `executeAutomationAsset` → `src/farmbench/engine/automation-effects.ts#applyAutomationEffect` and `automation-assets.ts#useAutomationAsset`.
