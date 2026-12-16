# Prompt budget truncation - agent-readiness audit

Lens: final prompt-window trimming preserves decision-critical alerts,
deadlines and enabling tools.
Persona: an AI agent run through the deterministic `ScriptedProvider`
(cross-checked with `MockProvider`) on a fixed seed (`--seed 1`), driving a busy
late-season day whose prompt overflows the discovered window, with the per-run
`transcript.json` captured.

**Verdict: READY-WITH-GAPS.** The prompt window is discovered, the trim order is explicit, the alert step keeps a deadline floor and records dropped ids, and the char-level floor cut preserves critical alerts, deadlines and enabling tools. But the first trim step cuts notices to the last 25 by id with no protection and no dropped-notice record, so the one actionable notice can disappear before anything else is trimmed.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Tool exposure | [01-tool-exposure.md](01-tool-exposure.md) | Observe + enabling tools in the text tool line. |
| 2 | Window discovery | [02-window-discovery.md](02-window-discovery.md) | Explicit > model context x4 > 12k; 4k floor. |
| 3 | Prompt assembly | [03-prompt-assembly.md](03-prompt-assembly.md) | Alerts, deadlines and tools rendered first. |
| 4 | Overflow detection | [04-overflow-detection.md](04-overflow-detection.md) | `overflow` when still over and not truncated. |
| 5 | Trim steps | [05-trim-steps.md](05-trim-steps.md) | Fixed ordered list; notices first. |
| 6 | Deadline survival | [06-deadline-survival.md](06-deadline-survival.md) | Deadline alert floor and critical floor cut. |
| 7 | Enabling-tool survival | [07-enabling-tool-survival.md](07-enabling-tool-survival.md) | Dropped critical tools recorded; notices not. |
| 8 | Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Window fields in transcript; no busy-day probe. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed
doc/artifact; **runtime-probed** = none (no targeted test was indispensable - a
busy late-season scripted run is too heavy for this audit);
**historical** = CHANGELOG/lat.md past change.
