# Night-passes farmer audit

Narrow lens: standing Night rules and nightly scheduler passes execute in order - is ordered nightly execution live, observable and correct?

- Prompt: `prompts/extra-prompts/operations/08-night-passes-farmer.md`
- Declared setup for the persona walk: seed `1`, ruleset `realism_v1`, standard diversified opening, 365-day horizon; the persona registers standing Night rules, advances into Night, and records what each rule and pass changes.
- Runtime: **not re-probed** (source-only batch; no dispatcher probe executed).
- Design docs read: `lat.md/scheduler.md#Standing night automations`, `lat.md/scheduler.md#Capital automation`, `lat.md/scheduler.md#Scheduling loop`, `lat.md/simulation.md#Tick ordering`, `README.md`.

## Overall verdict: **Nightly passes are real and ordered; one rule kind is notice-only and two shared kinds are ambiguous**

`runNightAutomations` has exactly one live caller - the scheduler system - and it runs once per Night close, first in the Night scheduler pass, before carry-over and dispatch. It executes real state effects for seven of nine automation asset kinds through existing inventory/herd seams. The suspected seam is partly true: five of the six rule kinds never propose work orders (only `irrigation_timer` does), and on a farm with no automation capital every one of them yields an advisory (`no_execution_seam`) instead of work. Worse, the `security` rule kind can *never* produce a state effect because both assets that serve it are `notice_only`, yet the execution log reports `applied: true`.

### Technical result

- Standing rules visible before Night: **via `get_automation_status`, not the observation** (`FB-08-04`).
- `AUTOMATION_RULE_KINDS` complete: **verified** (6 = unique profile ruleKinds).
- `runNightAutomations` fires every rule in array order: **verified** (single caller, deterministic order).
- `runTick` invokes the night runner at the right boundary: **indirectly via the scheduler system, at the Night close tick - verified**.
- Capital rules produce real effects: **7 of 9 asset kinds real; generator and camera notice-only** (`FB-08-01`).
- Scheduler passes after standing rules: **verified in code order**.
- Advisory-only kinds: **`security` is advisory-only; all non-irrigation kinds are advisory until capital exists**.
- Execution log distinguishes notice-only from state change: **no** (`FB-08-03`).
- Unbound multi-asset rule kinds bind exactly one asset: **false** (`FB-08-02`).

### Economic result

Not a profitability audit. The irrigation rule is the only standing rule that can create productive work without buying capital; the others are capital-gated, which the advisory notice explains.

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

Finding counts: Critical 0 · High 0 · Medium 0 · Low 4.
