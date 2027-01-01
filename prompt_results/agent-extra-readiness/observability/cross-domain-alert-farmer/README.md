# Prompt: The cross-domain-alert-farmer

Audit of FarmBench for the narrow observability lens: **alert fan-in preserves
severity order, uniqueness and late-activating seams**. Target prompt:
`prompts/extra-prompts/observability/06-cross-domain-alert-farmer.md`.
Re-derived from current source and fixed-seed probes on 2026-12-29.

## Verdict

**Works — the alert fan-in is live, severity-ordered, de-duplicated, and a
critical alert raised by a mid-run (late-activated) livestock entity reaches
the merged alert list and ranks first.**

The prompt's listed *suspected* seam is not present in the current tree: the
fan-in now de-duplicates by id before returning, `AlertObservation.severity`
accepts `critical`, and `zoneBriefingAlerts` no longer downgrades a critical
zone alert to `high`. Three minor residual items are recorded in
[findings-and-fixes.md](findings-and-fixes.md) (one published alert helper with
no live caller, an uncapped observation alert payload, and a sort-before-merge
ordering nuance that the final re-sort repairs).

**Post-audit implementation (2026-12-31): all four findings (F1–F4) are
implemented and verified.** The nutrition share alert helper is live through
the observation fan-in, the observation alert list is bounded at 100 with
reconciling `alertCount`/`alertsDropped`, `buildObservationTail` merges before
sorting, and a dead apiary colony now raises a `critical` alert. See the
"Implementation status" section of
[findings-and-fixes.md](findings-and-fixes.md).

- Technical support: alert fan-in live, ordered, unique — verified by
  `source-verified` anchors and six fixed-seed `--seed 1` dispatcher probes.
- Economic result: not re-probed over a full 365-day dispatcher year (see
  limitation below); the committed scripted seed-1 reference artifact has no
  alert-fan-in telemetry.

## Evidence summary

| Check | Result | Evidence class |
|---|---|---|
| `get_observation` registered, admitted and callable for seed 1 | pass | runtime-probed |
| `*Alerts` feeds into the observation | 47 fan-in contributions (44 direct + 3 appended, including nested `domainObservationAlerts`) | source-verified |
| Fan-in order (`alertPriority` then id) | pass — 36/36 alerts sorted | runtime-probed |
| Duplicate-id collapse | pass — 0 duplicate ids; injected duplicate event collapsed to highest severity | runtime-probed |
| Critical from a late-activated entity outranks earlier warnings | pass — `WITHDRAWAL_ACTIVE:H-002` at index 0 on day 3 | runtime-probed |
| `AlertObservation.severity` accepts `critical` | pass | source-verified |
| `zoneBriefingAlerts` preserves zone `critical` | pass | source-verified |
| Every alert `enablingTool` resolves to a registered tool | pass — 0 invalid references | runtime-probed |
| Alert clears/settles after the mechanic elapses | pass — withdrawal cleared after 48 ticks | runtime-probed |

## Report contents

- [verification.md](verification.md) — method, probe transcripts, limitation
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and exact fixes
- [01-tool-exposure.md](01-tool-exposure.md)
- [02-alert-sources.md](02-alert-sources.md)
- [03-fan-in.md](03-fan-in.md)
- [04-severity-order.md](04-severity-order.md)
- [05-uniqueness.md](05-uniqueness.md)
- [06-late-activating-seams.md](06-late-activating-seams.md)
- [07-action.md](07-action.md)
- [08-evidence-and-settlement.md](08-evidence-and-settlement.md)

## Method

- Docs read first: all non-test `lat.md` docs (headline/section scan), with
  detailed reading of `lat.md/tools.md#Observations`,
  `lat.md/engine-support.md#Zones and spatial readers`,
  `lat.md/simulation.md#Phase clock`, `lat.md/state-model.md#Active domains`,
  `lat.md/tool-plumbing.md`, and the root `README.md`.
- Evidence classes used: `source-verified` (file/symbol + live-caller chain),
  `runtime-probed` (fixed-seed `--seed 1` dispatcher probe), `test-backed`
  (existing unit test pins the behaviour).
- **Known limitation:** a full 365-day live dispatcher year is impractical
  here (~15 s per simulated day, ~81 s per 12 simulated days). Year-scale
  evidence is drawn from the committed seed-1 reference artifact
  (`docs/reference/scripted-year-baseline.json`), which is produced by the
  scripted driver, not by the live dispatcher, and carries no alert-fan-in
  telemetry. See [verification.md](verification.md#limitations).
