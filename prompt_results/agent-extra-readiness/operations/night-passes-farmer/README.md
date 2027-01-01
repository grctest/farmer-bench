# The night-passes farmer

Audit of FarmBench's standing Night rules and nightly scheduler passes under one
narrow systems lens: do standing rules and nightly scheduler passes execute in
order, through the public tool surface and the 365-day season?

Prompt: `prompts/extra-prompts/operations/08-night-passes-farmer.md`.
Audit date: 2026-12-29. Re-derived from the current tree and fixed-seed
`--seed 1` dispatcher probes.

## Overall verdict (post-implementation, 2026-12-31)

**Works — standing Night rules and nightly scheduler passes execute in order
through the public tool surface, are observable before and after the Night,
settle real ledger state, and every defect raised in the 2026-12-29 audit has
been fixed and verified with targeted tests/probes.**

- **Works:** `runNightAutomations` runs once per Night inside the scheduler tick
  (at the night→morning boundary), is phase-guarded, iterates enabled rules in
  persisted order, executes real effects through capital assets, and writes
  ledger postings, state mutations, work orders, notices and `lastAutomationNight`.
  The public `set_automation` / `buy_automation` / `service_automation` /
  `get_automation_status` tools are reachable with closed provider schemas, and
  `buildObservation` exposes `infrastructure.automation` before and after the Night.
- **Advisory seam is now disclosed before registration:** `set_automation`
  returns `advisoryOnly`, `prerequisite`, `ruleAssets` and `catalog`; the schema
  is the real 11-key contract; default-id collisions with differently scoped
  rules are refused instead of overwriting.
- **Irrigation proposal:** `irrigation_timer` still proposes a work order and
  needs a pivot machine plus activation for water delivery, but every refusal
  now names its exact blocker (`auto_activate_disabled`, `no_controller_asset`,
  `no_pivot_machine`, `no_operator`) instead of always blaming a missing pivot.
- **Notice volume:** `AUTOMATION_RULE_ADVISORY` is deduplicated once per rule
  per year and `no_execution_seam` no longer adds a duplicate
  `AUTOMATION_EXECUTED` notice; `AUTOMATION_EXECUTED` notice ids are unique.
- **Docs vs code:** `lat.md/scheduler.md#Standing night automations` matches the
  code call order and documents the internal pass order.
- **Blocked (F9, Info):** the committed seed-1 reference-year baseline
  (`docs/reference/scripted-year-baseline.json`) still does not exercise
  automation; regenerating it is out of scope for this pass (golden artifacts
  must not be updated), so this is an artifact/comparability blocker rather
  than a runtime defect. Multi-night bound execution is covered by
  `tests/unit/engine/night-passes-farmer-regressions.test.ts`.

The 2026-12-29 audit evidence below is retained as the audit baseline; see
[findings-and-fixes.md](findings-and-fixes.md#implementation-status-2026-12-31)
for per-finding implementation status.

## Audit baseline (2026-12-29)

## Stage results

| Stage | Result | Evidence |
|---|---|---|
| [01 Orientation](01-orientation.md) | Works — rules, kinds, catalog and last-night executions are observable | `source-verified`, `runtime-probed` |
| [02 Rule kinds](02-rule-kinds.md) | Works as an enum — all 6 kinds have a Night seam, but 5/6 need a purchased asset | `source-verified`, `runtime-probed` |
| [03 Night runner](03-night-runner.md) | Partial — ordered and live, but not phase-gated internally and docs contradict call order | `source-verified`, `runtime-probed` |
| [04 Tick wiring](04-tick-wiring.md) | Works — fires at the night→morning boundary; agent never sees the night phase | `source-verified`, `runtime-probed` |
| [05 Capital rules](05-capital-rules.md) | Works — real feed, health, maintenance, labour and wear effects; camera is `applied: true` with no state change | `source-verified`, `runtime-probed` |
| [06 Scheduler passes](06-scheduler-passes.md) | Partial — carry-over and dispatch follow the rules, but an unactivated proposal is a dead end that night | `source-verified`, `runtime-probed` |
| [07 Notice seam](07-notice-seam.md) | Finding — 5/6 rule kinds are advisory without capital; notice volume is unbounded | `source-verified`, `runtime-probed` |
| [08 Evidence and settlement](08-evidence-settlement.md) | Partial — real settlement and 5-day/year-boundary proof; no 365-day live year and no committed automation evidence | `source-verified`, `runtime-probed`, `reference-artifact` |

## Report contents

- [verification.md](verification.md) — evidence classes, anchor/caller checks, probe commands, test state, limitations
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and file/symbol fixes
- Stages: [01](01-orientation.md), [02](02-rule-kinds.md),
  [03](03-night-runner.md), [04](04-tick-wiring.md),
  [05](05-capital-rules.md), [06](06-scheduler-passes.md),
  [07](07-notice-seam.md), [08](08-evidence-settlement.md)
- Fixed-seed probes under `probes/`:
  - `probe-night-passes-surface.seed1.ts` + `.out` — orientation and tool visibility
  - `probe-night-passes-rules.seed1.ts` + `.out` — all 6 rule kinds, order, work order, notices
  - `probe-night-passes-capital.seed1.ts` + `.out` — asset purchase, feed/vent/camera effects, ledger
  - `probe-night-passes-multiday.seed1.ts` + `.out` — 5-day fixed-seed walk
  - `probe-night-passes-observation.seed1.ts` + `.out` — `buildObservation` and status view after Night
  - `probe-night-passes-year-boundary.seed1.ts` + `.out` — day-365 Night tick
  - `probe-night-passes-dispatch-order.seed1.ts` + `.out` — auto-activation gate diagnostic
  - `probe-night-passes-rule-overwrite.seed1.ts` + `.out` — same-kind rule overwrite
  - `probe-night-passes-schema.seed1.ts` + `.out` — provider-visible automation tool schemas

## Method and limitation

- Evidence classes: `source-verified`, `runtime-probed` (fixed-seed `--seed 1`
  dispatcher probes), `test-verified`, `docs-verified`, `reference-artifact`.
- A full 365-day live dispatcher year is impractical in this environment (~10 s+
  per simulated day). Year-scale evidence is therefore a 5-day fixed-seed walk
  plus a day-365 Night boundary probe, backed by a check of the committed
  seed-1 reference artifact (`docs/reference/scripted-year-baseline.json`).
  That artifact is produced by the scripted driver, which registers no standing
  rules and buys no automation assets (its single
  `storm-outage-automation-farmer` lens injects an unbound asset only), so it
  does not evidence the Night automation loop. `verification.md` records the
  limitation.
