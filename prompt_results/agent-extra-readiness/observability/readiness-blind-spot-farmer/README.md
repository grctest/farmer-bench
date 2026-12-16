# Readiness blind spot - agent-readiness audit

Lens: crew and herd readiness name the exact due chore and enabling tool.
Persona: an AI agent on a fixed-seed (`--seed 1`) season reads crew/herd
readiness each phase and tries to satisfy a due chore from what the row says,
including an alternative when a capability is blocked.

**Verdict: READY-WITH-GAPS.** Readiness reaches the observation from the live
care ledger, but herd-care rows collapse reasons into one due day, use reason
codes `husbandry_task` does not accept, always advertise `husbandry_task`, and
declare blocked-capability alternatives that are never populated.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Tool exposure | [01-tool-exposure.md](01-tool-exposure.md) | Observe + husbandry tools registered. |
| 2 | Care status source | [02-care-status-source.md](02-care-status-source.md) | Ledger-derived reasons and penalty. |
| 3 | Readiness in observation | [03-readiness-in-observation.md](03-readiness-in-observation.md) | One due day, generic tool. |
| 4 | Alternative paths | [04-alternative-paths.md](04-alternative-paths.md) | Fields declared, never emitted. |
| 5 | Crew readiness | [05-crew-readiness.md](05-crew-readiness.md) | Rich worker rows with qualification. |
| 6 | Action | [06-action.md](06-action.md) | `husbandry_task` settles chores. |
| 7 | Feedback | [07-feedback.md](07-feedback.md) | Care ledger updates; readiness reason clears. |
| 8 | Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | No readiness-to-action probe. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed
doc/artifact; **runtime-probed** = none (no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.
