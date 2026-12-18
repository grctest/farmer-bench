# Paused-TTL-overdue-bump farmer — agent-readiness audit

Lens: paused orders cancel at the bounded 21-day TTL while overdue orders get only a bounded
nightly priority bump (cap 7) and a 21-day overdue horizon. Persona: an AI agent playing a
365-day season through the public tool surface with a fixed seed, pausing orders through
breakdowns and operator gaps, counting nights, and watching the Night pass.

**Verdict: READY-WITH-GAPS (fixes partially landed since the prior audit).** The pause TTL,
the overdue bump cap and the overdue horizon are all enforced in the live Night pass and are
persisted on the work order. The agent-facing observation now publishes the day counters and
caps, so the prior "no countdown" finding is resolved. What remains is *authority drift*: the
Night stale-cancel path does not call the comparator the docs call "single", the overdue
horizon uses a different boundary (`>` vs `>=`), and two generic resume helpers can reactivate
a paused order without `autoResumeDecision` re-validation.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Status, reason, day counters, caps and enabling tools are observable. |
| 2 | Pause creation | [02-pause-creation.md](02-pause-creation.md) | Every pause stamps day + year; breakdown/operator/weather paths live. |
| 3 | TTL boundary | [03-ttl-boundary.md](03-ttl-boundary.md) | Cancels at exactly 21 paused days, but not via the documented shared comparator. |
| 4 | Overdue bump | [04-overdue-bump.md](04-overdue-bump.md) | +1/night, capped at 7, persisted; budget is lifetime per order. |
| 5 | Overdue cancel | [05-overdue-cancel.md](05-overdue-cancel.md) | Cancels on day 22 past due (`>`), one day later than "at 21 days" prose. |
| 6 | Resume decision | [06-resume-decision.md](06-resume-decision.md) | Bounded state machine is live; precedence order differs from docs. |
| 7 | Resume probe | [07-resume-probe.md](07-resume-probe.md) | Tool resume is guarded; two helper paths bypass the decision. |
| 8 | Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Bounds are persisted state, not advisory; no runtime re-probe performed. |

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings with exact
file/symbol fixes and a **Resolved since prior audit** subsection.

## Evidence labels

- **source-verified** — read directly in this checkout (all findings).
- **doc-cited** — `lat.md/scheduler.md`, `lat.md/simulation.md`, `lat.md/tools.md`,
  `lat.md/operator-dashboard.md`, `lat.md/machinery-labor.md`.
- **runtime-probed** — none. Per operator instruction no tests or dispatcher probes were run;
  runtime behavior was not re-probed. Findings rely on static file/symbol and live-caller
  evidence only.
- **historical** — the prior report in this folder, used only as a lead.

## Scope

Read all non-test `lat.md` docs and the root `README.md`; traced the carry-over helpers,
scheduler Night pass, tool registry, observation layer, machinery repair path and tick order.
Farmer home life, succession, and unrelated tech trees were not audited.
