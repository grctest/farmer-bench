# Agent readiness review (v3) — the crew-development farmer

This folder audits whether an AI agent can run **one narrow strategy end-to-end**: a people-builder farm whose edge is a skilled, reliable crew — assigning production specialties, certifying and training workers, capping delegated spend, and running standing duty rosters — through FarmBench's public tool surface over a full 365-day season. It compares the intent in the non-test `lat.md/` knowledge graph and the root `README.md` against the **current** shipped code and verifies key claims with fixed-seed (`1`) dispatcher probes. No live model provider was invoked.

This is a genuine re-analysis derived from current code and seed-1 probes. This scenario has no v1/v2 folder; the sibling `agent-readiness-v3/large-crew-multi-foreman-farmer/` audit was read for cross-cutting context only. Every finding below was re-derived from current source; no line numbers were inherited from prior audits.

## Scope

- **In scope:** the four-phase/365-day clock; hire market and worker records; closed production specialties and skill floors; paid seeded certification exams and training skill gain; per-worker spend limits and `APPROVAL_REQUIRED` delegation; standing duty rosters and their Night labour-pass attendance; the three separate worker scores (work quality, attendance reliability, review discipline) and their effects on settlement and conduct; NAV/profit result.
- **Out of scope:** foreman org charts and delegation politics beyond spend/review mechanics; agronomy depth; marketing; the farmer's home life and succession; model-provider evaluation.

## Method

1. Read every non-test `lat.md/*.md` file plus the root `README.md` (excluded `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`), with special attention to `lat.md/machinery-labor.md`, `lat.md/community-welfare.md`, `lat.md/environmental-systems.md`, `lat.md/finance.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, `lat.md/scoring.md`, `lat.md/scheduler.md`, `lat.md/agent-readiness.md` and `lat.md/runner-scripts.md`. Semantic `lat search` is unavailable without an LLM key in this environment, so direct reads were used.
2. Adopted an agent's perspective: fresh `createRun({ seed: '1' })`, `createSession`, and tool calls via `invokeTool`, advancing three interactive phases plus reflection/`end_day` per day.
3. Cross-checked each of the seven stages against handlers, engine systems, registry assembly, dispatcher guards, schemas, invariants and observation.
4. Probed: tool count (401), hire market pool (12, index 0 skill 0.95), hire skill binding and onboarding ramp, specialty assignment, certification pass + skill gain, spend-limit `APPROVAL_REQUIRED`, roster Night materialization and care-ledger stamping, score readouts, and a full-year NAV comparison.

Citations use `lat.md/<file>#<Section>` and `src/<path>:<line>` or `src/<path>#<symbol>`. All source was read from `/workspace/farmer-bench/src`; the local `/workspace` mount returned intermittent EIO to Bun/Node, so probes were executed against a byte-identical sequential copy on a stable filesystem.

## Bottom line (fresh)

The crew-development tech tree is **wired end-to-end and settles real state for most actions, but its central promise — that assigning specialties and developing workers changes work outcomes — is only partly delivered.** What works now: `get_hire_market` exposes the seeded pool with skill/reliability/wage (`get_hire_market`, probe pool 12, index 0 skill 0.95); `hire_worker` binds candidate skill and an onboarding ramp; `manage_workforce` `certify` charges a $60 seeded exam, on a pass grants a real safety certificate and raises skill (probe: sprayer_applicator, skill 0.9 → 1.0); `spend_limit` plus foreman delegation returns `APPROVAL_REQUIRED` on an over-limit order (probe: 40 ac × 1800 c = 72,000 c; limit 1,000 → `APPROVAL_REQUIRED`, limit 200,000 → OK); standing duties materialize in the Night labour pass with seeded attendance and stamp the herd care ledger (probe: feed duty days 2–4, `lastFedDay: 4`); and the three scores are genuinely separate fields.

What breaks or degrades NOW: **a worker's assigned `specialty` is never read by any production system** — it is stored on the seam, validated by an invariant, and advertised in the tool description, but it does not gate work, change `workerSkillFactor`, or appear in observation (`CD-1`, High). The **attendance-reliability score never rolls** from actual present/late/no-show outcomes (`CD-2`, Medium), and duty attendance has no score/payroll effect beyond the care-ledger stamp (`CD-3`, Medium). Certification exam RNG is not addressed by worker id, so same-day same-cert retries deterministically repeat (`CD-4`, Medium). The roster's closed `CareTask` vocabulary is undiscoverable and rejects common chore names (`CD-5`, Medium). No profitable fixed-seed crew reference exists and whole-farm economics remain uncalibrated (`CD-8`, Info).

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| CD-1 | High | NEW | `specialty` is written/validated but never read by any production logic; specialty assignment is cosmetic. |
| CD-2 | Medium | NEW | Attendance-reliability score is fixed at hire; never recomputed from duty or chore attendance. |
| CD-3 | Medium | NEW | Standing-duty attendance only stamps the care ledger; no-shows do not touch scores, pay or morale. |
| CD-4 | Medium | NEW | Certification exam draw is keyed by (day, cert) only; same-day retries repeat deterministically and waste fees. |
| CD-5 | Medium | NEW | `manage_workforce roster` uses a closed `CareTask` list not enumerated in the tool description/errors. |
| CD-6 | Low | NEW | Specialty, reliability and per-worker review discipline are absent from observation/performance readouts. |
| CD-7 | Low | NEW | Duty rotation uses global completion count, not a per-duty round robin. |
| CD-8 | Info | still-open | No profitable fixed-seed crew result; whole-farm economics uncalibrated (cross-cutting, cf. large-crew CF-11). |
| CD-9 | Low | still-open | Night quit roll uses fixed `QUIT_PROBABILITY`, ignores reported `resignationRisk` (cross-cutting, cf. large-crew CF-5). |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation — hire market, worker records, specialties/skills/scores/gaps |
| [stage-2-specialties.md](stage-2-specialties.md) | Specialties — closed vocabulary, skill floors, effect on assigned work |
| [stage-3-certification-and-training.md](stage-3-certification-and-training.md) | Certification & training — seeded exams, real safety certificates, skill gain |
| [stage-4-spend-authority.md](stage-4-spend-authority.md) | Spend authority — per-worker limits, `APPROVAL_REQUIRED` delegation |
| [stage-5-rosters.md](stage-5-rosters.md) | Rosters — standing duty rotations, Night attendance, care-ledger settlement |
| [stage-6-scores.md](stage-6-scores.md) | Scores — work quality / attendance reliability / review discipline kept separate, effects |
| [stage-7-profit.md](stage-7-profit.md) | Profit — 365-day NAV, quality/incident/payroll payoff vs cosmetic development |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings and exact file/symbol-level fixes |

## Severity legend

- **Critical** — a documented core action is unusable or crashes the run (none found in this narrow scope).
- **High** — a load-bearing mechanic for this strategy is missing or inert, so the strategy cannot work as designed.
- **Medium** — a competent agent can still proceed, but the loop is degraded, unobservable, or misleading.
- **Low / Info** — robustness, cohesion, documentation, calibration or evidence caveats.
