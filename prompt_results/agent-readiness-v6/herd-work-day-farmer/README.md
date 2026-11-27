# Herd-work-day farmer — agentic readiness audit (v6)

## Overall verdict

**Partially functional.** The mustered-session loop is live: booking charges and records a session, weigh uses a seeded reading, drench ignores caller-forged FEC in favor of a diagnostic-derived value, and the vaccine fridge warms without power at Night. No full-season probe was run, so profitability and second-cycle behavior remain unverified.

- **Technical support:** Partial-to-strong. All five herd-work helpers have live registry/Night callers; operator qualification and diagnostic prerequisites are enforced; condition and cold-chain effects reach status and disease consumers.
- **Economic viability:** Not demonstrated. Session cost, drench treatment/withdrawal, power and follow-up effects are modeled, but no fixed-seed 365-day result was probed. Technical support and economic viability are reported separately.

## Scope

`prompts/scenario-prompts/54-herd-work-day-farmer.md` §3 stages 1–7: orientation, booking, weigh sessions, drench decisions, cold chain, condition follow-through, profit. Fixed seed `--seed 1 (proposed, not executed)`, `standard` ruleset, standard config livestock present, no herd-work seam, 365-day season horizon.

## Method and evidence labels

- Worked source-first: the prompt was read in full and current `src/` was read before findings were formed. Design intent was then cross-checked against the focused non-test `lat.md/*.md` docs and root `README.md`/`CHANGELOG.md`. A prior v6 folder README was viewed only for output format and as a lead; current status was re-derived from source and is not inherited from it.
- Evidence labels: **source-verified** (current code read), **committed-artifact** (dated committed evidence), **historical** (prior report), **runtime-probed** (none — no probe was run).
- No operator authorization was given for a public-dispatcher probe; no live model provider, `bun test`, check chain, CLI dispatch, script, or runtime probe was executed. No source, test, catalog, config, or `lat.md/` file was modified.

## Severity counts

| Critical | High | Medium | Low |
| --- | --- | --- | --- |
| 0 | 0 | 2 | 2 |

## Stage documents

| Stage | Verdict | Document |
| --- | --- | --- |
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Booking | Partially functional | [stage-2-booking.md](stage-2-booking.md) |
| 3 Weigh sessions | Partially functional | [stage-3-weigh-sessions.md](stage-3-weigh-sessions.md) |
| 4 Drench decisions | Partially functional | [stage-4-drench-decisions.md](stage-4-drench-decisions.md) |
| 5 Cold chain | Partially functional | [stage-5-cold-chain.md](stage-5-cold-chain.md) |
| 6 Condition follow-through | Partially functional | [stage-6-condition-follow-through.md](stage-6-condition-follow-through.md) |
| 7 Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

1. HW-01 — Booking creates only a muster record, not a scheduler work order
2. HW-02 — Operator qualification silently drops caller skill arguments
3. HW-03 — Drench withdrawal ticks are a hard-coded constant rather than a product rule
4. HW-04 — feedHazardTrigger has no production caller outside a local helper

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
