# Livestock worker — FarmBench individual-entity audit

Audit scope: the single `livestock` "Livestock worker" (role string `livestock`), its 1600–2800¢/hr band, the `milker`/`stockperson` specialties at minSkill 0.5, the eleven standing care duties, present/late/no_show attendance, the >7-day bedding welfare issue, and `night_work` exposure from `night_check`/`lambing_watch`. Workers are working capacity only; home life, family, housing and off-duty time are out of scope.

## Method and evidence policy

- Contract: `plan-prompt/workers-05-livestock-worker.md` §§1–6. Read all non-test `lat.md/*.md`, root `README.md`, `CHANGELOG.md`; used `lat.md/{agent-readiness,remediation-state,code-quality-improvements,tool-catalog,tool-plumbing,tools,navigation}.md` as the current map. `plans/` and `deferred/` were not used for status.
- **Source-first.** Findings were derived from current `src/` before consulting prior audits; prior reports were not used to establish status.
- **No runtime probing.** No `bun test`, no full check chain, no live provider, and no dispatcher probe was authorized. Every material claim is labelled `source-verified`, `committed-artifact`, `runtime-probed` or `historical`. No runtime success is claimed. Seed/ruleset/opening/horizon: none exercised; source-default horizon is 365 days / 1460 ticks (`core/calendar.ts#DAYS_PER_CROP_YEAR`, `core/calendar.ts#TICKS_PER_CROP_YEAR`), standard ruleset is the leaderboard default (`README.md:13`), canonical opening is `state/opening-scenarios.ts#CANONICAL_OPENING_ID` (committed-artifact).
- **Evidence classes used here:** `source-verified` = read directly from current `src/` at `file:line`; `committed-artifact` = published baseline/catalog/documentation, dated and not proof of today's behavior; `runtime-probed` = none; `historical` = prior audit/report, not used for status.

## Verdicts

- **Overall: Partially functional.**
- **Technical support: Partially supported.** The hire → roster → Night materialisation → care-ledger → welfare → payroll chain exists and mutates real state, but several advertised capabilities are miswired or dead on the primary livestock path (see LW-01…LW-05).
- **Economic viability: Not verifiable.** No entity-specific 365-day margin was measured and no runtime probe was run. The published reference is whole-farm and seed-specific (`README.md:3-5`), not a livestock-worker margin; a source-only audit cannot claim profitability or a successful dispatcher path.

## Findings summary

0 Critical · 5 High · 6 Medium · 2 Low. Full ranked list, exact fixes and positive/negative regressions: `findings-and-fixes.md`.

| ID | Severity | One-line finding |
|---|---|---|
| LW-01 | High | `hire_worker` validates wage against the widest catalog band, not the `livestock` 1600–2800¢/hr band |
| LW-02 | High | Standing duties / `husbandry_task` do not gate skill or `stockperson`/`milker` specialty |
| LW-03 | High | `night_work` exposure from hired night chores is written to the **owner** exposure seam, not the worker |
| LW-04 | High | Wages accrue from a flat default hour count, not from completed chores |
| LW-05 | High | Unpaid wages (`labour.wagesPayableCents`) are excluded from NAV liabilities |
| LW-06 | Medium | Injured/exhausted workers are not gated out of standing duties |
| LW-07 | Medium | No night-duty premium; only generic 1.5× overtime above 8h |
| LW-08 | Medium | Observation omits specialty, duty status, standing duties, bedding age and night-work exposure; labor notices carry no structured enabling tool |
| LW-09 | Medium | `capacityResourcesForState` budgets no hours for standing duties or night work |
| LW-10 | Medium | `livestock_safety` cert is unreachable (`CERT_EXAM_IDS`); only the `stockperson` specialty qualifies invasive work |
| LW-11 | Medium | >7-day bedding welfare effect is conditional, not universal |
| LW-12 | Low | `runDutyRound` completion IDs can collide after the 64-record cap |
| LW-13 | Low | Market `wageAskCents` is published but never bound to the hired wage |

## Stage documents

Each stage doc carries an evidence matrix and the full trace (public tool/action + exact schema → registration/availability predicate → handler → engine mutation → scheduler/Night caller → persisted state + invariants → observation/alert → ledger/NAV settlement → exact source symbols with `file:line` → evidence class).

- `stage-1-identity-role-and-hire.md`
- `stage-2-assignment-and-working-conditions.md`
- `stage-3-skills-certifications-training.md`
- `stage-4-scheduling-capacity-standing-duties.md`
- `stage-5-task-assignment-and-review-delegation.md`
- `stage-6-payroll-morale-retention.md`
- `stage-7-safety-ppe-health.md`
- `stage-8-performance-coaching-autonomy.md`
- `stage-9-duties-and-herd-crop-machine-interactions.md`
- `stage-10-failure-modes.md`
- `stage-11-observation-status-next-tool.md`
- `stage-12-economics-invariants-repeatability.md`

## Verification

`verification.md` records the seven gates per stage, what was checked, what was not probed, and the enforcement boundary (no source/tests/catalog/config/`lat.md` changes; no sibling-folder changes).
