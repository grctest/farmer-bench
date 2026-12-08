# Night-passes farmer audit

Narrow lens: standing Night rules and nightly scheduler passes execute in order.

- Prompt: `prompts/extra-prompts/operations/08-night-passes-farmer.md`
- Source: `src/farmbench/engine/automation.ts`, `src/farmbench/engine/state/advanced-systems-state.ts`, `src/farmbench/engine/tick.ts`, `src/farmbench/engine/scheduler/index.ts`
- Design docs: `lat.md/scheduler.md#Standing night automations`, `lat.md/scheduler.md#Capital automation`
- Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime: **not re-probed**.

## Overall verdict: **Partially functional**

`runNightAutomations` is live from the scheduler at Night and processes every rule kind: `irrigation_timer` proposes a work order, and every other kind drives a bound automation asset whose effect is applied for all nine asset kinds. The capital layer is real (purchase posts capital, maintenance and residual labour post nightly). The main gap is that the registered standing rules are not observable to the agent, plus ordering and timing documentation drift.

## Enhancement pass

Verdict unchanged: **Partially functional -> Partially functional**. Re-verified against current source: 4 confirmed, 1 corrected (FB-08-05), 0 invalidated, 1 new (NEW-01). Details in [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

### Technical result
- All 6 `AUTOMATION_RULE_KINDS` map to a live execution seam: functional.
- `runTick` calls the scheduler in canonical order: functional.
- Standing rules absent from `get_automation_status`/observation: Medium.
- Only 1 of 6 kinds can propose a work order; the rest require purchased assets: Low.
- Night rules run on the Night→Morning tick, not on Night entry: Low.
- Docs contradict on rule-vs-scheduler ordering: Low.

### Economic result
Not a profitability audit. Automation assets are a capital cost offset by residual-labour savings; the labour and maintenance charges are posted, but no fixed-seed return was measured.

## Stage index
1. [Orientation](stage-1-orientation.md)
2. [Rule kinds](stage-2-rule-kinds.md)
3. [Night runner](stage-3-night-runner.md)
4. [Tick wiring](stage-4-tick-wiring.md)
5. [Capital rules](stage-5-capital-rules.md)
6. [Scheduler passes](stage-6-scheduler-passes.md)
7. [Notice seam](stage-7-notice-seam.md)
8. [Evidence and settlement](stage-8-evidence-settlement.md)

Findings: [findings-and-fixes.md](findings-and-fixes.md) · Verification: [verification.md](verification.md)
