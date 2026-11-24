# Aquaculture / fish-pond farmer — agentic readiness audit (v4)

A fresh current-state audit of whether an AI agent can build a pond, stock fingerlings, wait through the growth window, harvest and sell fish through the public tool surface over 365 days. v4 re-derives every v3 finding against the current tree; v1/v2/v3 folders were consulted and their proposed fixes re-verified against source, not copied.

## Scope

- In scope: pond build/capital/NAV, stocking, nightly growth/health/survival, husbandry, harvest work order, `sellFish`, provisional catalog prices, active-domain/observation/discoverability, and profit (`prompts/14-aquaculture-fish-pond-farmer.md` §3).
- Out of scope: livestock/crop/processing depth except where a pond prerequisite depends on them; home life/succession.

## Method

1. Read `prompts/14-aquaculture-fish-pond-farmer.md` in full; read v3 README + findings + stage docs and consulted v1/v2; read `CHANGELOG.md` and `lat.md/agent-readiness.md` (V2, Post-v2, Final, V3 sweep, V3 remediation, persona sections).
2. Re-opened every `src/...` file cited by a v3 `still-open`, `NEW`, or `FIXED`-with-residual finding. All cited symbols/lines were confirmed. A light seed-1 probe checked tool registration (`get_fish_pond_status: true`, `manage_fish_pond: true`, `advance_aquaculture_night: true`, `start_fish_harvest_work_order: false`, `get_enterprise_status: true`) and three read tools; full-season probes were not re-run. All other findings are **source-verified, runtime not re-probed**; no probe result is fabricated.
3. Consulted `scripts/check-reference-year.ts` / `docs/reference/scripted-year-baseline.json` for the profitability finding.

## Fresh bottom line

Aquaculture is **wired and mostly reachable**, and several v3 residuals closed after v3. Confirmed **FIXED since v3**: the `manage_fish_pond` provider schema now exposes `pondId` (`src/farmbench/tools/input-schema-fallbacks.json`: `"manage_fish_pond":["action","pondId"]`, N3); `sellFish` now prices consumed lots from their settled `valueCents`/grade rather than a flat constant (`src/farmbench/engine/animal-enterprises.ts:706`, N6); husbandry care now posts a real cost (`POND_CARE_COST_CENTS = 500` at `:37`, charged at `:637`, N7 half); pond full-capital NAV/field/cap gates, unique lot ids, active domain, nightly tick system and regression tests all persist (F3/F6/N1/N2).

Genuinely **still-open**: unit economics are negative by construction — 300¢ cost vs 270¢ revenue per fingerling (`src/farmbench/engine/animal-enterprises.ts:27-31`, F1, external-data); pond prices remain engine constants absent from the catalog/source register (F7, external-data); `get_enterprise_status` still omits aquaculture (F2); `advance_aquaculture_night` remains an uncallable phase-`N` tool duplicating the wired tick system (N4, probe confirmed registered); the harvest work order is pro-forma and its enabling tool `start_fish_harvest_work_order` is not registered (N5, probe confirmed absent); there is no `cropStand` conflict check when building a pond (F5); the season chain is not in `LIFECYCLE_CHAINS` (N8); and the `aquaculture_year` driver polls a surface with no pond data (N9). No REGRESSED defects.

Verdict: the self-contained pond cycle is mechanically usable and settles cash, but it is still a dead end economically until fish price/cost data are calibrated — an explicit external-data decision, not a local wiring fix.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| F1 | Critical | still-open | Negative unit economics: 300¢ cost vs 270¢ revenue per fingerling (external data). |
| F2 | Critical | PARTIAL | `pondId`/status/lever added; `get_enterprise_status` still omits aquaculture. |
| F3 | High | FIXED | Pond capital booked at full resale; build NAV-neutral. |
| F4 | High | PARTIAL | Growth/health/survival real; water/power gates absent, season notice-only. |
| F5 | Medium | still-open | No `cropStand` conflict check before building a pond. |
| F6 | Medium | FIXED | Unique fish-lot ids. |
| F7 | Medium | still-open | Prices are engine constants, not catalog/provisional data (external data). |
| F8 | High | PARTIAL | 2/3 profitable (seed 1 unprofitable), whole-farm flags bidirectionally checked; no pond-only reference or gate. |
| N1 | High | FIXED | Remediation pass, changelog and regressions cover aquaculture. |
| N2 | Medium | FIXED | `aquaculture` active domain and `get_fish_pond_status` tool. |
| N3 | Medium | FIXED | `manage_fish_pond` schema now includes `pondId`. |
| N4 | Medium | still-open | `advance_aquaculture_night` uncallable phase-`N` tool (probe). |
| N5 | Medium | still-open | Pro-forma harvest work order; dangling enabling tool (probe). |
| N6 | Medium | FIXED | Grade/settled value reaches cash at sale. |
| N7 | Medium | PARTIAL | Care cost posted; no water/power consumption or gates. |
| N8 | Low | still-open | Season chain not registered; season window notice-only. |
| N9 | Low | still-open | `aquaculture_year` driver polls `get_enterprise_status` (no pond data). |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Can the agent discover ponds? status/lever/notices |
| [stage-2-build.md](stage-2-build.md) | Pond builder, capital/NAV, field/cap gates |
| [stage-3-stocking.md](stage-3-stocking.md) | Fingerling purchase, caps, water/power/season gates |
| [stage-4-growth-window.md](stage-4-growth-window.md) | Nightly growth/health/survival, care, notices |
| [stage-5-harvest.md](stage-5-harvest.md) | Harvest work order, yield/grade, labor |
| [stage-6-sale.md](stage-6-sale.md) | `sellFish`, price source, grade-to-cash |
| [stage-7-profit.md](stage-7-profit.md) | Pond-cycle economics, published reference flags, catalog data |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, v3→v4 status, exact fixes |

## Severity legend

- **Critical** — the persona cannot be profitable at all.
- **High** — core advertised mechanic pays nothing/cannot fire/misleads.
- **Medium** — partial mechanic, dead/uncallable helper, or observability gap.
- **Low** — notice-only or coverage drift.
- Status: **FIXED** verified closed; **still-open** re-confirmed; **PARTIAL** improvement with residual; **NEW**/**REGRESSED** none in v4.
