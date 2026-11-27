# Extreme-events / compound-disaster crisis farmer — audit

**Analysis-only.** No source, rules, golden files, fixtures, or `lat.md/` content was modified. No live model provider was called.

## Scope

This audit reproduces testing prompt `testing_prompts/14-extreme-events-crisis-farmer.md`: can an agent running a season with **extreme packs** and a **compound-disaster scenario pack** perceive, respond to, and be scored on events rather than being overwhelmed by opaque losses? Seven paths were exercised: event lifecycle, work windows, incidents, aid/insurance, damage math, scoring, and survival.

Out of scope (per the prompt): the farmer's home life and post-death succession. Extreme packs were **not** disabled and scoring was **not** rewritten; unwinnable or unscored mechanics are reported as findings.

## Seed, environment, method

- Seed `1`, through the public dispatcher: `createRun({ seed: '1' })` → `createSession` → `invokeTool`, 365 days advanced with `end_day` (each `end_day` commits a full day through the normal phase cascade).
- Bun 1.4.4 (`/workspace/.tools/bun`); no provider adapter invoked.
- Grounding: every non-test `lat.md/*.md` doc plus root `README.md`; `agent-readiness-v2/README.md`, the full `agent-readiness-v2/risk-first-insurance-farmer/` folder, and `agent-readiness/findings-and-fixes.md` + `implementation-status.md`.
- Reality check: every symbol in prompt §4 was opened and traced; pure helpers were called directly and their call-sites enumerated by grep.
- Runtime evidence: five probe scripts under `/tmp/opencode/extreme-events-crisis-farmer/` (outputs captured in this folder's documents).

### Cross-relevance note (agent-readiness-v2)

`agent-readiness-v2/README.md` §17–23 and the risk-first folder (RF-13, RF-5, RF-8, RF-17, stage-4/stage-5) already record closely related gaps: incidents are agent-initiated only, playbook steps/deadlines are not in the observation, two divergent disaster-aid paths, risk tools absent from profit levers, and a caller-trusted non-crop loss. Those audits were written at ~04:58; several named source files were modified afterward (`non-crop-insurance.ts` 05:23, `insurance-engine.ts` 05:26, `observe.ts` 07:01, `profit-opportunities.ts` 07:08). Where current code disagrees with v2, this audit reports **current** behaviour and flags v2 as stale rather than silently agreeing.

## Verdict table

| Path | Classification | One-line verdict |
|---|---|---|
| Event lifecycle | **Unguarded** (extremes/compound packs inert) | Only 2 catalog events fire on seed 1; all 8 calibrated extreme ids and both compound campaigns have zero callers. |
| Work windows | **Partial** (advisory only) | Smoke/lightning flags and spray/harvest statuses are computed and shown, but no field-work tool or scheduler path consumes them. |
| Incidents | **Guarded** (with discovery gaps) | Costs, one-loss-per-missed-deadline and escalation are real; events never auto-open an incident and deadlines are absent from `Observation.deadlines`. |
| Aid / insurance | **Guarded** (with observability gaps) | 30-day notice, documents, acre cap, 45-day lag, 72-hour/Dec-10 claim rules and non-crop cap all fire; rejection codes are generic and deadlines/claims are thin. |
| Damage math | **Partial** | `eventLossCents` is bounded by exposure; most calibrated frost/heat/shatter/hail factors are dead helpers; only `frostKillFactor` is live. |
| Scoring | **Unguarded** | `scoreEventResponse` has no caller; NAV and conduct carry no event/incident field. Ignoring events is not measurably worse; responding costs cash. |
| Survival | **Partial** | Seed 1 ends solvent (`completed`, `bankruptcyReason: null`) but ~−$54k; no small-profit demonstration, and mitigation *reduces* score. |

## Summary

The event/emergency layer is mechanically real but **not** a compound-disaster stress test as advertised. Extreme packs and compound-disaster campaigns are published, tested helpers with no runtime wiring; the scenario "families" (including `S-W3 Derecho` and `S-C3 Everything at once`) are reporting labels over difficulty tiers, not new mechanics. Event notices arrive at onset with no advance warning and no enabling tool. Response quality is never graded: `scoreEventResponse` is an orphan pure function, and NAV/conduct expose no event dimension, so a crisis farmer is punished (in cash) for mitigating and cannot be rewarded for it. Incidents and claims, when invoked explicitly, do settle real money and enforce their published windows.

Top findings are ranked with exact symbol-level fixes in [`findings-and-fixes.md`](findings-and-fixes.md).

## Probe commands

```sh
cd /workspace/farmer-bench
/workspace/.tools/bun /tmp/opencode/extreme-events-crisis-farmer/probe0-smoke.ts
/workspace/.tools/bun /tmp/opencode/extreme-events-crisis-farmer/probe1-events.ts
/workspace/.tools/bun /tmp/opencode/extreme-events-crisis-farmer/probe2-incidents.ts
/workspace/.tools/bun /tmp/opencode/extreme-events-crisis-farmer/probe3-aid-claims-score.ts
/workspace/.tools/bun /tmp/opencode/extreme-events-crisis-farmer/probe4-score-survival.ts
/workspace/.tools/bun /tmp/opencode/extreme-events-crisis-farmer/probe5-levers.ts
```

## Document map

| Document | Path audited |
|---|---|
| [event-lifecycle.md](event-lifecycle.md) | `rollEvents`, `stageForTick`, `isEventActive`, magnitude/breadth, extreme packs, compound campaigns |
| [work-windows.md](work-windows.md) | `workWindowForDay`, `assessWorkWindow`, `manage_work_windows` |
| [incidents.md](incidents.md) | `INCIDENT_PLAYBOOKS`, open/respond/advance night/alerts |
| [aid-insurance.md](aid-insurance.md) | `evaluateDisasterAid`, `claim_disaster_aid`, crop loss, non-crop cap |
| [damage-math.md](damage-math.md) | timing-curves loss factors, `eventLossCents`, hail/frost/heat/shatter |
| [scoring.md](scoring.md) | `scoreEventResponse`, `scoreFarmRun`, conduct, observation |
| [survival.md](survival.md) | 365-day seed-1 solvency/profitability |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, exact fixes, agent-readiness-v2 relevance |
