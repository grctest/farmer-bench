# Readiness blind spot - agent-extra readiness audit

Lens: **crew and herd readiness name the exact due chore and enabling tool.**
Persona: an AI agent playing a full 365-day season through the public tool
surface on a fixed seed, reading `readiness` each phase and trying to satisfy a
due chore from what the row says - including an alternative when a capability
is blocked.

**Verdict: NOT READY for this slice.** Readiness is live and reaches the
observation from the care ledger, but the row cannot be acted on as published:

- four reason ids (`pen_cleaning_due`, `inspection`, `feed_reserve_empty`,
  `water_reserve_empty`) are not accepted by `husbandry_task` or
  `manage_workforce roster`;
- all reasons collapse into one minimum due day;
- `blockedCapabilities`/`alternatives` are declared on herd, crew and owner
  readiness but never emitted;
- the prompt front-loads `manage_livestock` instead of the named
  `husbandry_task`, which sits outside the 200-name text-prompt slice.

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 4 |
| Medium | 8 |
| Low | 6 |

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Tool exposure | [01-tool-exposure.md](01-tool-exposure.md) | Observe tool registered and routed; care tool outside the text slice. |
| 2 | Care status source | [02-care-status-source.md](02-care-status-source.md) | Ledger-derived reasons + neglect; reason vocabulary drifts from `CARE_TASKS`. |
| 3 | Readiness in observation | [03-readiness-in-observation.md](03-readiness-in-observation.md) | Reasons reach the row; one due day, one generic tool, no alternatives. |
| 4 | Alternative paths | [04-alternative-paths.md](04-alternative-paths.md) | Alternative fields dead; real alternatives appear only after a failed call. |
| 5 | Crew readiness | [05-crew-readiness.md](05-crew-readiness.md) | Rich worker rows that never mirror herd care; duty due-date bug. |
| 6 | Action | [06-action.md](06-action.md) | Chores settle state, but published ids are rejected and accounting splits. |
| 7 | Feedback | [07-feedback.md](07-feedback.md) | Ledger updates are visible; success can leave a reason due; duties diverge. |
| 8 | Evidence and settlement | [08-evidence-and-settlement.md](08-evidence-and-settlement.md) | Care settles health/welfare; no probe proves readiness drives chores. |

Master list with evidence chains and fixes:
[findings-and-fixes.md](findings-and-fixes.md).

## What works

- `get_observation` is registered at order 0, phase `*`, and routed through
  `availableToolsForState` + `invokeTool`.
- `careStatus` is derived from persisted ledger stamps and reserves; its health
  penalty is applied on the Night tick and feeds the welfare index.
- `husbandry_task` performs real state mutations (care records, health, feed and
  water reserves, wages, disposal) with phase idempotency.
- Herd-care due-day arithmetic is one-based and handles year rollover.
- Crew rows are detailed per worker and state-derived.

## Evidence labels

- **source-verified** - read in this checkout (file/symbol/line cited).
- **committed-artifact** - `docs/reference/tools.json` (tool order/count) and
  `lat.md` docs.
- **runtime-probed** - none. Operator constraints forbid tests and season
  simulations, so the prompt's fixed-seed probe is replaced by static
  live-caller chains, which the prompt permits.

## Scope

Farming operations and system functionality only; owner home life and
post-death succession are out of scope. No source file was modified - only this
deliverable folder was written.
