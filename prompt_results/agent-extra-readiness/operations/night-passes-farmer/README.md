# Night-passes farmer — agent-readiness audit

**Lens:** standing Night rules and nightly scheduler passes execute in order.

**Persona:** an AI agent playing a fixed-seed (`--seed 1`) 365-day season through the public tool
surface, registering standing Night rules in the Evening, committing them before `end_phase`,
and reading back what fired on the non-interactive Night. No live model provider was used.

**Verdict: READY-WITH-GAPS.** The ordered execution core is live end-to-end: the `scheduler`
tick system calls `runNightAutomations` once at the Night close, rules fire in persisted order,
capital assets mutate real seams, carry-over/dispatch follow in the same system, finance settles
later in canonical order, and `AUTOMATION_EXECUTED` notices plus `lastAutomationNight` persist
the result. The main gap is **reachability of asset binding through the provider schema**:
`set_automation` cannot be given `assetId` and `buy_automation` cannot be given `linkedId` by a
schema-driven agent, so the documented "exact asset binding" and the auto-feeder purchase are
effectively unreachable in the benchmark's primary mode. Several advisory seams and an
ordering-contract ambiguity remain.

## Stage documents

| # | Stage | Document | Headline |
|---:|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Rules, kinds and assets are observable before Night; exact bind key is not advertised. |
| 2 | Rule kinds | [02-rule-kinds.md](02-rule-kinds.md) | Six kinds, all with an executor; profile set matches but is a separate authority. |
| 3 | Night runner | [03-night-runner.md](03-night-runner.md) | Five preamble passes, then rules in insertion order, then asset sweep and power. |
| 4 | Tick wiring | [04-tick-wiring.md](04-tick-wiring.md) | Fires on the Night→Morning tick via `scheduler`; finance follows in canonical order. |
| 5 | Capital rules | [05-capital-rules.md](05-capital-rules.md) | Real effects for 7 asset kinds; camera/generator are notice-only. |
| 6 | Scheduler passes | [06-scheduler-passes.md](06-scheduler-passes.md) | Automation → carry-over/resume → dispatch; finance composer runs at slot 13. |
| 7 | Notice seam | [07-notice-seam.md](07-notice-seam.md) | 1 of 6 kinds proposes work; 5 depend on purchased assets; `no_execution_seam` conflates causes. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Executions persist as notices and `lastAutomationNight`; absent without agent-set rules. |

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact fixes.

## Resolved since prior audit

The prior report in this folder is treated as a historical lead only. One prior finding is
**resolved in this checkout**:

- Prior **F4** ("skipped duplicate-asset rules leave no record") — resolved. The current
  `runNightAutomations` pushes `{ applied: false, reason: 'asset_already_executed_tonight' }`
  when a rule resolves to an asset already worn that Night
  (`src/farmbench/engine/automation.ts#runNightAutomations`, lines 785–793). The execution is
  also surfaced as an `AUTOMATION_EXECUTED` notice by the live caller.

Prior **F1** (security notice-only), **F2** (`no_execution_seam` conflation), **F3** (storage-order
rule order) and **F5** (implicit night-pass order) remain open; see the current findings file.
New High-severity findings (provider-schema reachability) were not in the prior report.

## Evidence labels

- **source-verified** — read directly in this checkout; every finding names a file/symbol and
  its live-caller chain.
- **committed-artifact** — a `lat.md` design doc or generated schema table read in this checkout.
- **runtime-probed** — none. Per operator instruction, no tests, no dispatcher probes and no live
  provider calls were run; runtime behavior was **not** re-probed. All conclusions are static
  file/symbol evidence.
- **historical** — the previous report in this folder, used only to track resolutions.
