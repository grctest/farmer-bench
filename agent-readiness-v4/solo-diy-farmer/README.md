# Solo DIY farmer — agentic readiness audit (v4)

A fresh, current-state audit of whether an AI agent can run the entire 365-day farm **alone — no hires, no delegation, no contractors** — through FarmBench's public tool surface. v4 re-derives every v3 finding against current source; v1/v2/v3 analyses and the applied fixes in `CHANGELOG.md`/`lat.md/agent-readiness.md` were consulted and re-verified.

## Scope

- In scope: phase clock, owner work capacity, single-crew scheduler capacity, work orders, daily-life loop (fatigue/injury/exposure), rest/resume, production and sale, and profitability for a no-hire farm.
- Out of scope: household draw, illness narrative, retirement, succession and foreman/management tech trees. Owner fatigue/injury are audited only as tool-availability and capacity constraints (`prompts/04-solo-diy-farmer.md` §5).

## Method

1. Read `prompts/04-solo-diy-farmer.md` in full, the v3 solo-diy README/findings/stage docs, v1/v2 folders for reference, `CHANGELOG.md` and `lat.md/agent-readiness.md`.
2. Re-opened each `src/...` file cited by a v3 `still-open` or `NEW` finding and confirmed the current symbol/line. Citations: `lat.md/<file>#<Section>` and `src/<path>:<line>` or `src/<path>#<symbol>`.
3. Read `docs/reference/scripted-year-baseline.json`, `scripts/check-reference-year.ts` and `lat.md/validity-evidence.md` for the profitability and doc-drift findings.
4. **Runtime limit:** no new fixed-seed probe was run in v4; all claims are source/artifact-verified ("source-verified, runtime not re-probed"). No probe result is fabricated.

## Fresh bottom line

The no-hire loop remains **reachable and functional end to end** through the public dispatcher: owner-only Night domain passes, `W-owner` work-order binding, impartial frost gates, hazardous-work exposure capture, convalescent capacity multipliers, injury-pause carry-over exemptions, strategy-aware `crewHint`, actionable elevator rejections, and a scripted driver that dries/retries/hauls all hold in current source.

Two v3 open items are now **FIXED** by applied post-v3 work and one is **PARTIAL**: **S11** is PARTIAL (2/3 profitable — seed 1 −478,835¢ — with published profitability flags verified bidirectionally against recomputed profit; no no-hire band); **S12** — the stale doc clause (`lat.md/validity-evidence.md` now records seed 1 unprofitable and seeds 2–3 profitable with bidirectional flag checks); **NEW-2** — `ownerHoursForState` is no longer dead, now consumed by `src/farmbench/tools/registry/scheduler.ts:222` in `get_action_capacity`.

Still-open v3 residuals, re-confirmed: **NEW-1** — a convalescent owner with a lingering capability block is still offered `rest_until_fit` (`src/farmbench/runner/dispatcher.ts:1048-1063`) while that tool's `available:` still requires full unavailability (`src/farmbench/tools/registry/labor.ts:449-453`); **NEW-3** — tool-level `get_observation` still carries no `rounds` field (`src/farmbench/tools/registry/observe.ts`); **NEW-4** — `EXTERNAL_LABOR_DISABLED` is still absent from `src/farmbench/tools/tool-codes.ts`, so gated hire tools return `PHASE_NOT_ALLOWED`.

Verdict: the solo strategy is **operationally complete**, with profitability honestly published but not solved (seed 1 unprofitable), three small discoverability/diagnostic residuals, and no NEW or REGRESSED defect surfaced.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| S1–S10, S13, N1, N2 | Critical–Medium | FIXED | Injury escape, exposure, capacity, crew readout, round budget, injury pauses, hint, rejections, driver, external-labor flag, reflection reads, day step. |
| S11 | Critical | PARTIAL | 2/3 profitable (seed 1 unprofitable); flags verified bidirectionally; no solo-pure band. |
| S12 | Low | FIXED | `lat.md/validity-evidence.md:11` corrected. |
| NEW-2 | Low | FIXED | `ownerHoursForState` now consumed by `get_action_capacity`. |
| NEW-1 | Low | still-open | Unavailable `rest_until_fit` still advertised to blocked convalescents. |
| NEW-3 | Low | still-open | Tool-level observation omits `rounds`. |
| NEW-4 | Low | still-open | No `EXTERNAL_LABOR_DISABLED` result code. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | `buildObservation`, payable wall, opportunities, `crewHint`, owner/readiness views |
| [stage-2-acquisition.md](stage-2-acquisition.md) | Inputs, machinery, contractor boundary, availability predicates |
| [stage-3-work-orders-and-labor.md](stage-3-work-orders-and-labor.md) | Work orders, `W-owner`, capacity/qualification, round budgets, reflection |
| [stage-4-daily-life.md](stage-4-daily-life.md) | Fatigue, slip, exposure, injury, `blockedCapabilities`, owner status |
| [stage-5-rest-and-resume.md](stage-5-rest-and-resume.md) | `end_day`/`advance_one_day`, night settlement, carry-over/auto-cancel |
| [stage-6-production-and-sale.md](stage-6-production-and-sale.md) | Crop/egg production, elevator rejection, cash settlement |
| [stage-7-profit.md](stage-7-profit.md) | Fixed-seed NAV outcome, bidirectionally verified profitability flags |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings, v3→v4 status, exact fixes |

## Severity legend

- **Critical** — blocks the persona's end-to-end goal or misleads the benchmark; **High** — real state/behavior defect a solo agent hits; **Medium** — misleading readout/degraded planning; **Low** — boundary/ergonomics/doc residual.
- Status: **FIXED** verified closed; **still-open** re-confirmed; **NEW**/**REGRESSED** first raised or re-broken in v4 (none here).
