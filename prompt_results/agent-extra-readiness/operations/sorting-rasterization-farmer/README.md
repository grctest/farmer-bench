# Sorting and rasterization — audit

Lens: deterministic order sorting, preemption, and the two coverage-mask caps work as documented and are observable to the agent.

**Verdict: PARTIAL — sorting, preemption, rasterization, cell cap and invariants are live and now runtime-probed with bun; the 512-run fallback is effectively unreachable for realistic uniform zone progress, and the cap note is only indirectly agent-visible.** All findings re-verified against current `src/` this run.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1. Orientation | [01-orientation.md](01-orientation.md) | PASS (source-verified) |
| 2. Sort | [02-sort.md](02-sort.md) | PASS (source-verified + runtime-probed) |
| 3. Preemption | [03-preemption.md](03-preemption.md) | PASS (source-verified + runtime-probed) |
| 4. Rasterization | [04-rasterization.md](04-rasterization.md) | PASS (runtime-probed) |
| 5. Run cap | [05-run-cap.md](05-run-cap.md) | FAIL (runtime-probed) |
| 6. Cell cap | [06-cell-cap.md](06-cell-cap.md) | PASS (source-verified) |
| 7. Invariants | [07-invariants.md](07-invariants.md) | PASS (source-verified) |
| 8. Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | PARTIAL (runtime-probed) |

[findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and exact symbol fixes.

## Now-fixed / stale claims resolved this run

- **SR-03/SR-04 premises corrected:** the prompt's "tie-break by created tick then id" and "preempted order is paused" claims are stale — current source uses due-day-first tie-breaking and returns a `queued`+`stale` order. Recorded as premise corrections, not source defects.
- **Runtime capability resolved:** bun is available at `/workspace/.bun/bin/bun` (v1.4.5); the run-cap and rasterization claims are now runtime-probed rather than inferred.

## Design docs read

`README.md`; `lat.md/scheduler.md#Scheduling loop` / `#Coverage and zones` / `#Coverage encoding and zone commits` / `#Work orders` / `#Capacity`; `lat.md/spatial-internals.md#Cell addressing and hashing` / `#Coverage masks`; `lat.md/tools.md#Observations` / `#Dispatcher sessions`; `lat.md/tool-domains.md#Work-order tools`; `lat.md/runner-internals.md#Turn transcripts`; `lat.md/finance.md#Night settlement`; `lat.md/simulation.md#Phase clock` / `#Tick ordering` / `#Sleep and multi-day advance`; `lat.md/core-primitives.md#Calendar`; `lat.md/architecture.md#Rulesets and comparability`; plus remaining non-test `lat.md/*.md` docs.

## Evidence convention

- **source-verified** — direct reads of cited symbols and live-caller chains in the current checkout.
- **runtime-probed** — bun v1.4.5 deterministic probes of exported scheduler symbols with an `onNote` sink; no live model provider invoked.
- **committed-artifact** — probe results in stages 4/5/8.
