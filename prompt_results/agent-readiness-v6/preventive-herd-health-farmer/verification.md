# Verification — preventive herd-health farmer

## Method

1. Read the full prompt, then the permitted design docs only: root `README.md`, `CHANGELOG.md` (searched for PHH/herd-health terms — no entries found), and non-test Markdown directly under `lat.md/` (focus: `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `livestock-systems.md`, `livestock.md`, `community-welfare.md`, `compliance-trade.md`, `land-water.md`, `lat.md`, `provenance-integrity.md`, plus `cli-and-operations.md` for defaults). Did **not** read `plans/`, `deferred/`, or `lat.md/tests/**`/`.cache/**`.
2. Worked source-first: read current source for every symbol named in prompt section 4, then searched for callers (`grep`/direct reads) to distinguish live code from dead helpers. Only after forming findings consulted the prompt's "Current implementation notes" as historical leads; no other `agent-readiness*/`/`code-quality*/` report exists for this persona in the repo (verified by `find`/`grep` — no prior folder and no `PHH-` mentions anywhere in `prompt_results/`).
3. No tests, no check chain, no live model/provider call, and **no fixed-seed dispatcher probe** (operator did not authorize one). Runtime behavior was **not re-probed**. All claims are **source-verified**, **committed-artifact**, or **historical**; none are **runtime-probed**.

## Seed / ruleset / opening scenario / horizon (recorded, not re-probed)

| Field | Value | Source / class |
| --- | --- | --- |
| Seed | `1` (fixed mode default fallback) | `src/farmbench/settings.ts#resolveSeed` per `lat.md/cli-and-operations.md` — committed-artifact |
| Ruleset | `full` observability, `baseline` perturbation, `pragmatist` stance | `resolveRunSettings` defaults per `lat.md/cli-and-operations.md` — committed-artifact |
| Opening scenario | Default seeded farm with ≥1 livestock herd (health tools gated on `hasDomain(state,'livestock')` and `state.livestock.length > 0`) | source-verified (`registry.ts` 1041–1088; `herd-health.ts` 30/60/144) |
| Horizon | 365 days, 4 phases/day, 1,460 ticks; `absoluteDay = yearIndex*365 + day` | `README.md` — committed-artifact; `herd-health-programme.ts` 102–105 — source-verified |

## Seven-gate verification matrix

| Stage | Exposed | Reachable | Executed | Effective | Observable/recoverable | Settled/durable | Repeatable/economical | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 Orientation | ✓ one entry each, provider-visible | ✓ livestock gate | ✓ pure reads | ✓ combined reads expose all fields | ✓ alerts + enabling tools | n/a | ✓ read-only | Fully functional (thin health tool — PHH-18) |
| 2 Scheduling | ✓ order 94.1, unique | ✓ prerequisite + `buy_livestock` hint | ✓ immutable task write | ✓ tasks due/coverage | ✓ `UNKNOWN_TASK`/`RECORD_CAP_EXCEEDED`, due alerts | ✓ cap/invariants | ✓ reschedule identity stable; early runs unreachable (PHH-15) | Partially functional |
| 3 Diagnostics | ✓ order 94.2 | ✓ gates + cash | ✓ balanced vet/cash post | ✓ SCC/vaccinate only; 3 inert (PHH-14) | ✓ `SKILL_TOO_LOW`/`TASK_NOT_DUE`/`CERT_REQUIRED`, notices | ✓ cash from ledger, invariants | ✓ due gate blocks duplicate charges; SCC trap (PHH-16) | Partially functional |
| 4 Vaccination routing | ✓ three live routes | ✓ tools gated | ✓ all three charge/write | ✓ risk consumer live but one-pathogen cap (PHH-13); care gap (PHH-11) | ✓ result fields + enabling tools | ✓ 5-record/date/efficacy invariants | ✓ 30-day dup guard; efficacy stamp inconsistency on animal-care route | Partially functional |
| 5 Cold chain | ✓ `manage_herd_work`/reads | ✓ livestock gate | ✓ Night caller live from `createLaborSystem` | ✓ temp→excursion→efficacy | ✓ high-severity alert with enabling tool | ✓ non-negative counter invariant | ✓ outage creates/warms; no excursion decay; synthetic case (PHH-8) | Partially functional |
| 6 Coverage | ✓ read in health status | ✓ reads | ✓ per-herd fallback live at Night | ✓ up to 50% hazard reduction; no sale permission | ✓ misleading farm-wide 100 (PHH-12) | ✓ task invariants | ✓ empty vs complete path source-derived | Partially functional |
| 7 Profit | ✓ tool surface | ✓ gates | ✓ balanced postings | ✓ partial risk reduction vs high fees | ✓ withdrawal/quarantine codes | ✓ ledger/NAV across ticks | ⚠ economics not established (no probe) | Not verifiable (economics) |

Legend: ✓ verified by source inspection; ⚠ not established without runtime probe.

## What source evidence proves and what it does not

- **Proven (source-verified):** registry uniqueness and visibility predicates; livestock prerequisite and enabling-tool hints; state-derived skill and due gates (PHH-4/PHH-6 resolved); balanced vet/cash posting and cash re-derivation from ledger; Night wiring of `advanceHerdWorkNight`; cold-chain formula and thresholds; per-herd vs farm-wide coverage divergence; sale-gate quarantine/withdrawal blocks with no coverage bypass; invariant caps and date/efficacy bounds; absence of downstream consumers for three diagnostic results; source-derived arithmetic (e.g. ~60% SCC mastitis probability; ≤25% single-pathogen vaccine coverage; ~38,500c/year fee upper bound).
- **Not proven (no runtime probe):** that any dispatcher path succeeds for a given seed; that a 365-day run reaches terminal state without harness faults; persona profitability; that rejection/retry paths behave as coded under a live session. A source-only audit may establish a defect or an impossibility but must not claim runtime success, so no such claim is made.
- **Committed-artifact only:** seed/ruleset defaults, horizon narrative, design intent in `lat.md/`. Dated docs are not proof of today's runtime.

## Deliverable checklist

- [x] `README.md` index with verdict, technical/economic separation, evidence classes, seed/ruleset/scenario/horizon
- [x] One document per section-3 stage (01–07), each with evidence matrix + complete trace
- [x] `findings-and-fixes.md` — severity ranking, exact file/symbol fixes, positive + negative regression scenarios per finding, "Resolved since prior audit"
- [x] `verification.md` — this file
- [x] No tests run; no source/config/catalog/lat.md modifications; no subagents; no live model/provider call; no dispatcher probe
