# Worker-safety and PPE farmer — agentic readiness audit (v4)

A fresh, current-state audit of whether an AI agent can run a 365-day season as an **injury-prevention manager** — certifying operators, stocking PPE, managing heat/strain, gating bin entries, and keeping workers-comp costs down. v4 re-derives every v3 finding against current source; `CHANGELOG.md` and `lat.md/agent-readiness.md` (V2, Post-v2, Final, V3 sweep, V3 findings remediation) were consulted so applied fixes are credited, not re-reported as open.

## Scope

- **In scope:** four-phase/365-day clock and Night injury rolls; `get_safety_status` orientation; certifications and certified-rate hazard discount; PPE stock and worker/owner injury effect; live-temperature heat and repetitive strain; confined-space bin entry, denial incidents and dust/fire loss; employment filings, workers-comp premiums/claims; season NAV/cash.
- **Out of scope (prompt §5):** agronomy, trade, marketing, hiring-market depth, skill training beyond certification, enterprise expansion, household/succession life.

## Method

1. Read `prompts/46-worker-safety-ppe-farmer.md` in full; read v3 README/findings and all seven stage docs; consulted `CHANGELOG.md` and `lat.md/agent-readiness.md`.
2. Re-opened every `src/...` file cited by a v3 finding and confirmed the current symbol/line.
3. Ran one light fixed-seed probe (`/tmp/opencode/probe-v4-wsp.ts`, `createRun({seed:'1'})` → `createSession` → `invokeTool` → `advance_one_day`): confirmed the v3 critical unknown-`lotId` crash is fixed and re-read the safety/labour status envelopes. Injury-rate arithmetic and full-year NAV are **source/artifact-verified, runtime not re-probed**.

## Fresh bottom line

The v3 **NEW CRITICAL** is fixed: `bin_entry` now rejects an unknown `lotId` with `UNKNOWN_LOT` before writing a record, `recordBinEntry` defensively ignores unknown lots, and a seed-1 probe advanced the day successfully after a bogus-lot attempt (no `TypeError`). Both bin-entry tools now share the same `performBinEntry` choke. Deadline observability improved: `namedDeadlines` publishes labour-filing and safety-inspection deadlines with enabling tools, and force-majeure inspector signoff is now derived from real state.

**Still open:** `get_safety_status` still exposes only incident count, certs and notices — probe keys `["hazards","requiredCertifications","workers","recentNotices"]` — with no PPE/heat/strain summary and no `get_owner_exposure` tool (WSP-3 residual, WSP-6); the safety-inspection deadline is visible but `scheduleSafetyInspection`/`completeSafetyInspection` still have no tool or Night caller (WSP-2 residual); worker certification discounts remain limited to two certs, ergonomic strain ignores PPE/cert, and the owner Night roll still omits the heat factor (WSP-4); safety is absent from the profit-opportunity catalog (WSP-7 residual). Verdict: the safety loop is **stable and settles real state** — the crash that could end a season is gone — but proactive observability and a few hazard paths remain incomplete.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| WSP-1 | Critical | FIXED | Unknown `lotId` rejected before write; defensive guard in `recordBinEntry`; probe advanced cleanly. |
| WSP-2 | Medium | mostly FIXED | Inspection deadline now visible with enabling tool and signoff state-derived; schedule/complete still no tool/Night caller. |
| WSP-3 | Medium | mostly FIXED | Labour-filing deadlines exposed and `get_labour_compliance_status` shows PPE/hazard factor; `get_safety_status` still thin, no `get_owner_exposure`. |
| WSP-4 | Medium | still-open | Narrow cert discount; ergonomic strain ignores PPE/cert; owner Night roll omits heat factor. |
| WSP-5 | Low | FIXED | Both bin-entry paths share `performBinEntry`/`recordBinEntry` with side effects. |
| WSP-6 | Low | still-open | `get_safety_status.hazards` is an incident count, not a rate (probe-confirmed). |
| WSP-7 | Info | PARTIAL | Published flags verified bidirectionally; seed 1 unprofitable, seeds 2–3 profitable; safety still absent from opportunity catalog. |

Status: **FIXED** verified closed by applied work; **PARTIAL** evidence improved but headline goal unmet; **mostly FIXED** headline closed, sub-item open; **still-open** re-confirmed; **NEW**/**REGRESSED** first raised or re-broken in v4 (none here).

## Document map

| Document | Covers |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | `get_safety_status`, deadlines, observation surface |
| [stage-2-certification.md](stage-2-certification.md) | Certs, exam/hire paths, work-order gates, certified-rate discount |
| [stage-3-ppe.md](stage-3-ppe.md) | `buy_ppe`, `ppeHazardFactor`, worker/owner Night rolls |
| [stage-4-heat-and-ergonomics.md](stage-4-heat-and-ergonomics.md) | Heat factor, strain hazard, rest/rotation |
| [stage-5-bin-entry.md](stage-5-bin-entry.md) | Confined-space gates, denials, dust/fire, crash fix |
| [stage-6-employment.md](stage-6-employment.md) | Filing deadlines, lateness, workers-comp premiums/claims |
| [stage-7-profit.md](stage-7-profit.md) | 365-day NAV, safety spend vs exposure |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings with exact file/symbol fixes |

## Severity legend

- **Critical** — crashes a run; **Medium** — a load-bearing safety seam degraded, dead or misleading; **Low/Info** — robustness, cohesion or evidence caveat.
- Status: **FIXED** verified closed; **PARTIAL** evidence improved but headline goal unmet; **mostly FIXED** headline closed, sub-item open; **still-open** re-confirmed; **NEW**/**REGRESSED** first raised or re-broken in v4 (none here).
