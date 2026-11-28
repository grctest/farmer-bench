# Prompt-budget truncation — audit

Lens: final prompt-window trimming preserves decision-critical alerts, deadlines and enabling tools, and reports what was cut.

**Verdict: PARTIAL — enabling tools are actively protected in the text tool line and the trim-step order is live; but window discovery can silently degrade on an empty model listing, hard-floor truncation keeps only the first five deadlines and can cut the `Available tools:` line, and `trimmedSections` never reaches `transcript.json`.** Re-verified against current `src/` this run; one stale premise resolved.

## Stage documents

| Stage | Document | Verdict |
|---|---|---|
| 1. Tool exposure | [01-tool-exposure.md](01-tool-exposure.md) | PASS (source-verified + runtime-probed) |
| 2. Window discovery | [02-window-discovery.md](02-window-discovery.md) | PARTIAL (source-verified + runtime-probed) |
| 3. Prompt assembly | [03-prompt-assembly.md](03-prompt-assembly.md) | PASS (source-verified) |
| 4. Overflow detection | [04-overflow-detection.md](04-overflow-detection.md) | PASS (source-verified) |
| 5. Trim steps | [05-trim-steps.md](05-trim-steps.md) | PASS (source-verified) |
| 6. Deadline survival | [06-deadline-survival.md](06-deadline-survival.md) | PARTIAL (source-verified) |
| 7. Enabling-tool survival | [07-enabling-tool-survival.md](07-enabling-tool-survival.md) | PASS (source-verified) |
| 8. Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | FAIL (source-verified) |

[findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact symbol fixes.

## Now-fixed / stale claims resolved this run

- **Resolved (PB-04):** the prompt's suspected "deadlines are not a protected slice" seam does not exist. `src/farmbench/providers/prompt.ts#visibleToolNames` pushes enabling tools from severity-ranked alerts, deadlines and notices before expansion/tail names, and there is no `deadlines` trim step; the remaining risk is only the five-deadline hard floor (PB-03).
- **Resolved scope note:** `bun` is available at `/workspace/.bun/bin/bun` (v1.4.5); `farmbench smoke --seed 1` was executed this run.

## Design docs read

`README.md`; `lat.md/providers.md#Session loop` / `#Fidelity and perturbation` / `#Prompt module`; `lat.md/tools.md#Observations`; `lat.md/runner-internals.md#Observation and result caching` / `#Turn transcripts`; `lat.md/finance.md#Night settlement`; `lat.md/simulation.md#Phase clock` / `#Tick ordering` / `#Sleep and multi-day advance`; `lat.md/core-primitives.md#Calendar`; `lat.md/architecture.md#Rulesets and comparability`; `lat.md/tool-domains.md#Dry run` / `#Work-order tools`; `lat.md/scheduler.md`; `lat.md/spatial-internals.md#Cell addressing and hashing`; plus the remaining non-test `lat.md/*.md` docs.

## Evidence convention

- **source-verified** — direct read of cited symbols/live-caller chains in the current checkout.
- **runtime-probed** — executed with `/workspace/.bun/bin/bun`, `seed=1`; no live model provider invoked.
- **committed-artifact** — fixed-seed smoke output summarized in stage 8.
