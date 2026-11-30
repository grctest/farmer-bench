# Intercrop-grazing farmer — agentic readiness audit (v6, re-run against current source)

## Overall verdict

**Partially functional.** plant_intercrop, graze_cover_crop, terminate_intercrop and status are single provider-visible field_work registrations reaching real engine mutations, and the observation layer now names terminate_intercrop. A Critical blocker remains: terminate_intercrop requires a bound terminate_cover work order that companion-only fields cannot create.

- **Technical support:** Partial (one Critical core-loop blocker, 1 Medium, 3 Low open).
- **Economic viability:** Not verifiable from source; no fixed-seed 365-day persona run was executed.

## Scope and evidence frame

Prompt `prompts/scenario-prompts/60-intercrop-grazing-farmer.md` section 3, stages 1–7. Seed: `--seed 1 (proposed, not executed)`; ruleset: `standard`; opening scenario/state: canonical `standard`, active domains field_work/livestock; not instantiated; horizon: 365 days / four phases. companion competition ends at the implemented age; termination uses year-aware elapsed-rest math.

## Method and evidence labels

Source-first re-run against current src/ and lat.md/ on 2026-11-29. Labels: **source-verified** (current code read this session), **committed-artifact** (dated committed doc/reference, not proof of today's runtime), **historical** (prior folder text, status never inherited), **runtime-probed** (none: no dispatcher probe, bun test, check chain, or live model was authorized). Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds.

## Severity counts (open findings)

| Critical | High | Medium | Low |
|---|---|---|---|
| 1 | 0 | 1 | 3 |

## Stage documents

| Stage | Verdict | Document |
|---|---|---|
| 1 Orientation | Partially functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 Planting | Fully functional | [stage-2-planting.md](stage-2-planting.md) |
| 3 Grazing | Partially functional | [stage-3-grazing.md](stage-3-grazing.md) |
| 4 Termination | Not functional | [stage-4-termination.md](stage-4-termination.md) |
| 5 Herd accounts | Partially functional | [stage-5-herd-accounts.md](stage-5-herd-accounts.md) |
| 6 Cash-crop interplay | Partially functional | [stage-6-cash-crop-interplay.md](stage-6-cash-crop-interplay.md) |
| 7 Profit | Not verifiable | [stage-7-profit.md](stage-7-profit.md) |

## Top open issues

1. C-60-1 — [Critical] direct companion termination is unreachable behind a work-order prerequisite
2. M-60-2 — [Medium] 21-day companion regrowth ignores live rain and soil N
3. L-60-1r — [Low] get_intercrop_status still publishes only an alert count

## Now-fixed since the prior v6 audit (source-verified)

- M-60-1 (Medium) — observation enabling tools added (residual L-60-1r)

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source, 2026-11-30)

**Current verdict: Partially functional.** Re-traced against current `src/` (post-remediation working tree); earlier commit/date metadata above is **historical** and prior status was never inherited.
**Core gaps:** Critical 1, Medium 1, Low 3 open finding(s). Resolved: M-60-1 — cover-ready enabling tool. No runtime probe was run.

Resolved findings and their exact closing symbols are listed in `findings-and-fixes.md`; the stage verdicts in the index above were renewed against current `src/`. Runtime behavior was not re-probed.
