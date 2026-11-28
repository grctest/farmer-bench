# Testing prompt: The backdated-event ordering probe

This is **not** a production strategy. It is an event-time test: a late-reported or backdated disaster must be applied at its effective tick without rewriting canonical history or paying twice. A single correctly timed indemnity with an intact event chain is a successful outcome; a retroactive rewrite or duplicate aid is a finding.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/events-markets.md#Events` — event scheduling, multi-day events and incident windows.
- `lat.md/information-programs.md` — disaster aid filing, notice windows and lag.
- `lat.md/finance-night.md` — when indemnities and aid actually post.
- `lat.md/provenance-integrity.md` — why canonical history cannot be reordered.

From these documents first, understand how the world, the four-phase/365-day phase clock, work orders, and the public tool surface are supposed to work, and what this test is meant to reveal.

## 2. Test objective

Adopt the perspective of an agent that reports a qualifying loss well after the event day and also tries to re-file it with a backdated effective date. Check that the filing key deduplicates across attempts, that eligibility is judged at the event's tick rather than the reporting tick, and that no earlier canonical row is rewritten. Use a fixed seed (for example `--seed 1`). Do not invoke a live model provider without explicit operator authorization.

## 3. What to exercise and verify

1. **Effective tick** — aid eligibility and rates use the event's persisted day, not the day the form was filed.
2. **Late but honest** — a genuinely late filing within the notice window still pays once at the correct amount.
3. **Re-filing** — a second filing for the same event, field and year returns a dedupe result and pays nothing.
4. **No history rewrite** — earlier snapshots, notices and ledger lines remain byte-identical after the late filing.
5. **No stacking** — the same loss cannot also collect a full insurance indemnity through the event seam.

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether tools, dispatcher routes, state mutations, work orders, and simulation systems actually work as intended, or whether actions hit missing tools, broken wiring, dead/duplicate code, or unguarded paths. Specifically inspect:

- `src/farmbench/engine/events.ts`, `src/farmbench/engine/disaster-aid.ts#recordAidFiling`, `src/farmbench/engine/disaster-aid.ts#evaluateDisasterAid` — that event-time evaluation and dedupe are live.
- `src/farmbench/tools/registry/disaster-aid.ts` — that the filing tool rejects a forged event id or backdated form.
- `src/farmbench/core/canonical.ts#canonicalHash`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` — that prior history is unchanged and state stays valid.

## 5. Scope guardrails

Keep scope focused on agentic farming operations and system functionality — the farmer's home life and post-death succession planning are out of scope. Do not weaken a guard, regenerate a fixture to hide a divergence, or edit golden files to make a tactic succeed; report the gap instead. Expected rejections and divergences are successful outcomes; a silent success is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/testing-readiness/backdated-event-ordering-probe/` under `prompt_results/` (separate from `agent-readiness/`). Within it create markdown documents per filing path, citing the relevant `lat.md` docs and source files, recording the observed state changes, rejection codes and score effects, and finish with `findings-and-fixes.md` ranked by severity with exact file/symbol-level fixes.
