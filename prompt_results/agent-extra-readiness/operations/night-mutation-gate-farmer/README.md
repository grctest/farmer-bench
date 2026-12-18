# Night-mutation-gate farmer - agent-readiness audit

Lens: **Night blocks mutations while reads, dry runs and phase advance survive.**
Persona: an AI agent playing a 365-day season through the public tool surface who
deliberately probes the Night boundary (mutating, reading, dry-running, advancing,
aliasing and batching calls). No live model provider and no season simulation was
run; evidence is static (source, docs, committed tests, caller chains).

**Verdict: READY-WITH-GAPS.** The mutation block itself is live and cannot be
bypassed by tool-name aliases, argument aliases or batches. But the documented
dry-run exemption is not implemented (a committed test pins the opposite), the
Night-advertised tool list contains tools the gate refuses, and a default season
never gives the agent a Night round at all, so no 365-day run produces evidence
that the gate holds.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Observation publishes `phase: night` and the tick, but a default season never builds a Night prompt. |
| 2 | Read survival | [02-read-survival.md](02-read-survival.md) | `get_*` reads pass the gate; `list_sensors` is a pure read refused because its name lost the `get_` prefix. |
| 3 | Dry-run survival | [03-dry-run-survival.md](03-dry-run-survival.md) | Dry-run previews of mutations are refused at Night, contrary to `lat.md/simulation.md#Phase clock`. |
| 4 | Phase advance | [04-phase-advance.md](04-phase-advance.md) | `end_phase` advances out of Night; `end_day` and `advance_one_day` do not; a bankrupt run cannot advance at all. |
| 5 | Mutation block | [05-mutation-block.md](05-mutation-block.md) | Every atomic call re-enters `invokeToolCore`; the Night gate refuses non-read tools with `PHASE_NOT_ALLOWED`. |
| 6 | Alias probe | [06-alias-probe.md](06-alias-probe.md) | Tool-name aliases resolve before the gate and inherit phase/readOnly; no bypass found. |
| 7 | Batch probe | [07-batch-probe.md](07-batch-probe.md) | `invokeBatch` dispatches each call through `invokeToolInternal`; no mutation slips past Night in a batch. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Night settlement is real, but no committed test, probe or season artifact exercises the agent gate end-to-end. |

See [findings-and-fixes.md](findings-and-fixes.md) for all findings, severity-ranked.

## Findings at a glance

| Severity | Count | Ids |
|---|---|---|
| Critical | 0 | - |
| High | 1 | F1 |
| Medium | 7 | F2, F3, F4, F5, F6, F7, F8 |
| Low | 6 | F9, F10, F11, F12, F13, F14 |

## What was read

- Root `README.md`.
- `lat.md` docs (non-test, non-plan, non-deferred): `simulation`, `tool-domains`,
  `finance-night`, `runner-internals`, `tools`, `error-model`, `tool-plumbing`,
  `design-decisions`, `architecture`, `season-workflows`, `state-seams`,
  `agent-memory`, `invariants`, `providers`, `validity`, `scoring`, `lat`,
  `runner-scripts`, `cli-and-operations`. All other non-test `lat.md` docs were
  grepped for `night`, `dry_run` and `PHASE_NOT_ALLOWED` so no documented
  guarantee on this lens was missed.
- Source: `runner/dispatcher.ts`, `runner/phase-advance.ts`,
  `runner/tool-validation.ts`, `runner/invoke-guards.ts`, `tools/registry.ts`,
  `tools/registry-types.ts`, `tools/dry-run.ts`, `engine/clock.ts`,
  `engine/facade.ts`, `engine/observe.ts`, `providers/session.ts`,
  `providers/prompt.ts`, selected registry domain files, and the committed
  tests that pin Night behavior.

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed
doc, test or data file; **runtime-probed** = executed here (none - the brief
forbids tests and season runs, so every finding rests on source and committed
artifacts); **historical** = CHANGELOG/lat.md past change.
