# Solo do-it-yourself farmer — agentic readiness audit (v6)

## Overall verdict

**Partially functional.** The owner-only loop is exposed: work orders, owner binding, fatigue/injury gates, day stepping, Night settlement and sale all have live handlers. Source-verified gaps remain in owner-hour accounting and value integrity, and no solo-pure profitable reference exists. No runtime success is claimed.

- **Technical support:** Partial. `activate_work_order` checks owner unavailability/fatigue, and horizon guards exist in the dispatcher; however direct chores do not consume owner hours and shared free-feed value paths inflate NAV.
- **Economic viability:** Not demonstrated. Committed whole-farm artifacts show a seed-1 loss; the scripted reference is not a no-hire pure baseline.

## Scope

`prompts/04-solo-diy-farmer.md` §3 stages 1–7: orientation, acquisition, work execution, daily life, rest/resume, production/sale and profit for a single owner who never hires or delegates.

## Method and evidence labels

Read the prompt in full, all non-test `lat.md/*.md`, root `README.md` and `CHANGELOG.md`, then current `src/`. Prior audits consulted only after current-source analysis, as leads. Labels: **source-verified**, **committed-artifact**, **historical**; nothing runtime-probed. No tests, CLI commands, scripts, runtime probes or live providers were run.

## Severity counts

| Critical | High | Medium | Low |
|---:|---:|---:|---:|
| 0 | 1 | 2 | 0 |

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Acquisition | Partially functional | [stage-2-acquisition.md](stage-2-acquisition.md) |
| 3 Work execution | Partially functional | [stage-3-work-execution.md](stage-3-work-execution.md) |
| 4 Daily life loop | Partially functional | [stage-4-daily-life-loop.md](stage-4-daily-life-loop.md) |
| 5 Rest and resume | Partially functional | [stage-5-rest-and-resume.md](stage-5-rest-and-resume.md) |
| 6 Production and sale | Partially functional | [stage-6-production-and-sale.md](stage-6-production-and-sale.md) |
| 7 Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

1. SOL-01 — no solo-pure profitable reference; committed seed-1 artifact is a loss.
2. SOL-02 — direct chores pay cash but never consume owner hours, understating single-crew capacity use.
3. SOL-03 — shared free feed reserve value inflates NAV on owner-fed runs.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
