# Aquaculture / fish-pond farmer — agent-readiness audit (v3 re-analysis)

## Scope

This audit re-checks one narrow FarmBench strategy against the **current** codebase: an AI agent runs only a bounded fish-pond enterprise — build -> stock -> grow -> harvest -> sell — across a single 365-day season, with no crops, herds, bees, or processing lines. It asks whether that self-contained loop is genuinely exposed, reachable, and functional through the public tool surface, and whether it can turn a profit. Scope guardrails from the prompt apply: farmer home life, succession, and livestock/crop/processing depth are out of scope except where a pond prerequisite depends on them.

This is a genuine re-analysis (v3). The v1 (`agent-readiness/aquaculture-fish-pond-farmer/`) and v2 (`agent-readiness-v2/aquaculture-fish-pond-farmer/`) audits were read for reference only; every finding below was re-derived from current source and fresh fixed-seed probes.

## Method

1. Read every non-test `lat.md/*.md` doc plus the root `README.md`; excluded `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, and `deferred/`. Priority docs: `lat.md/livestock-systems.md#Routine procedures`, `lat.md/enterprise-economics.md`, `lat.md/catalog-domains.md`, `lat.md/catalog.md`, `lat.md/finance.md`, `lat.md/marketing-channels.md`, `lat.md/tool-catalog.md`, `lat.md/events-markets.md`, `lat.md/state-model.md#Active domains`, `lat.md/tools.md`, `lat.md/scoring.md`.
2. Read the v1 and v2 audit folders for status context, without copying their conclusions.
3. Verified implementation directly in `src/farmbench/**`, re-checking every cited line and symbol.
4. Ran fixed-seed (`seed: '1'`) probes through the public dispatcher path (`createRun` -> `createSession` -> `invokeTool`), scored with `scoreFarmRun`; no live model provider was invoked. Probes covered discovery/tool schemas, build + NAV, stock + care, 125-day grow-out, harvest + work order + two-cycle lot ids, `sell_fish`, a full 365-day cared and uncared season, and a no-op control.

## Fresh bottom line (current code)

**The pond loop is now mechanically complete and mostly wired, but it is still not agent-ready and still a financial dead end.** Unlike v2 — where aquaculture had been untouched by remediation — the final remediation pass landed substantial fish work: `CHANGELOG.md:17-19`, new tools (`build_fish_pond`, `stock_fish_pond`, `manage_fish_pond`, `get_fish_pond_status`, `harvest_fish_pond`, `sell_fish`, `advance_aquaculture_night`), a nightly growth/survival/health system in the canonical tick, an `aquaculture` active domain, field and per-acre gates, a harvest work-order gate, full-capital NAV, unique lot ids, and a status/observation surface.

What works now (verified):

- All pond operations exist, are registered as non-placeholder tools, mutate real state, and post real ledger entries for build, stock, and sale (`src/farmbench/tools/registry/crop-animal-expansion.ts:343-577`, `src/farmbench/engine/animal-enterprises.ts:361-710`).
- `build_fish_pond` now returns `pondId` and an `enablingTool`, requires an owned free field, enforces the pond cap, and is NAV-neutral on the holding basis (resale at full capital); probe: NAV stayed 26,586,000¢ across build.
- A real nightly lifecycle now advances growth, health, and survival with seeded weather, and care raises health; a harvest work order is required; fingerlings are capped per acre; lot ids are unique (`uniqueNoticeId`).
- `get_profit_levers` advertises a pond lever, observation carries a `ponds` view and harvest-ready/health alerts, and `activeDomains` gains `aquaculture` once a pond exists.

What still breaks the persona:

- **Unit economics are still negative and unchanged since v1**: 300¢ cost (200¢ fingerling + 100¢ feed) vs 1.5 lb x 180¢/lb = 270¢ revenue, i.e. **-30¢ gross margin per fingerling** (`src/farmbench/engine/animal-enterprises.ts:26-31`). Caring improves survival but every extra pound still loses money.
- **A fixed-seed 365-day pond season still loses money**: probe profit -5,443,837¢ with daily-ish care vs -5,408,987¢ for a no-op control; the pond-specific delta is about **-34,850¢**. No published profitable baseline exists.
- **Prices are still engine constants**, not catalog/provisional/source-registered data (the brief's known-open fish price/catalog item).
- Discovery is only partly fixed: `get_enterprise_status` still has no `aquaculture` field, and the observation `opportunities` slice (top 4) never surfaces the pond lever because its relevance (25) loses to four always-available levers.
- Several new wiring residuals: the care tool's provider schema omits `pondId`; the night-only `advance_aquaculture_night` tool is rejected `PHASE_NOT_ALLOWED`; the harvest work order is pro-forma with no labor posting and a dangling `start_fish_harvest_work_order` hint; fish grade is recorded but never priced; husbandry care is free; the pond season window emits notices but enforces nothing.

Net: the loop is **callable and coherent**, but an agent following the design docs cannot make this enterprise pay, and a few advertised actions are misleading. The persona remains a bounded side-enterprise, not a profitable standalone strategy.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| F1 | Critical | still-open | Negative unit economics: 300¢ cost vs 270¢ revenue per fingerling (`animal-enterprises.ts:26-31`), unchanged since v1. |
| F2 | Critical | partially fixed | `pondId`, status tool, observation `ponds`, alerts and profit lever added; `get_enterprise_status` and top-4 `opportunities` still omit aquaculture. |
| F3 | High | FIXED | Pond structure booked at full capital; build is NAV-neutral (`animal-enterprises.ts:426`); probe confirms. |
| F4 | High | partially fixed | Nightly growth/health/survival, care, fingerling cap, work-order gate and season notices now real; no water/power/season gates, care is free, work order is pro-forma. |
| F5 | Medium | mostly fixed | Field requirement, pond cap and enabling hints now in the builder; no `field.cropStand` conflict check. |
| F6 | Medium | FIXED | Unique fish-lot ids via `uniqueNoticeId`; probe: two same-year harvests -> two distinct ids. |
| F7 | Medium | still-open | Prices remain module constants; no catalog JSON, `PROVISIONAL_REGISTER` or `SOURCE_REGISTER` fish entry. |
| F8 | High | still-open | No profitable pond-only reference; full-year probe loses ~5.44M¢ vs ~5.41M¢ no-op. |
| N1 | High | FIXED | Final remediation pass added fish tools, changelog entries and regression tests. |
| N2 | Medium | FIXED | `aquaculture` active domain and `get_fish_pond_status` tool now exist. |
| N3 | Medium | NEW | `manage_fish_pond` provider-facing schema omits `pondId`, so a schema-driven native caller cannot target a pond. |
| N4 | Medium | NEW | `advance_aquaculture_night` (phase N) is rejected `PHASE_NOT_ALLOWED`; it duplicates the already-wired tick system. |
| N5 | Medium | NEW | Harvest work order is pro-forma (no labor posting, NO_CREW gate skipped) and the `start_fish_harvest_work_order` hint names a nonexistent tool. |
| N6 | Medium | NEW | Fish grade is recorded on the lot but `sellFish` ignores grade/lot value, so health quality never affects revenue. |
| N7 | Medium | NEW | Husbandry care posts no feed/water/labor cost and no water/power check gates growth. |
| N8 | Low | NEW | Pond season window is notice-only and `AQUACULTURE_SEASON_CHAIN` is not in `LIFECYCLE_CHAINS`. |
| N9 | Low | NEW | `aquaculture_year` lifecycle driver only polls `get_enterprise_status`, which contains no pond data. |

Severity legend: **Critical** = persona cannot be profitable or cannot be entered through advertised discovery surfaces; **High** = major mechanic, settlement, or integrity gap that blocks a clean end-to-end agent season; **Medium** = correctness, economics, or discoverability gap that degrades the loop without fully blocking it; **Low** = polish or coverage gap. Status: **FIXED** = verified resolved; **partially fixed** / **mostly fixed** = core defect resolved with named residual; **still-open** = verified broken in current code; **NEW** = first recorded in this v3 audit.

## Document map

| Document | Stage / scope |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Discovery: enterprise status, profit levers, observation, tool visibility. |
| [stage-2-build.md](stage-2-build.md) | Pond build, field requirement, capital posting, NAV, prerequisites. |
| [stage-3-stocking.md](stage-3-stocking.md) | Fingerling purchase, per-acre cap, gates, enabling tool. |
| [stage-4-growth-window.md](stage-4-growth-window.md) | Nightly growth/health/survival, care, season window, 365-day fit. |
| [stage-5-harvest.md](stage-5-harvest.md) | Work-order gate, yield, labor, grade, repeat cycles. |
| [stage-6-sale.md](stage-6-sale.md) | `sell_fish`, price source, cash settlement, grade pricing. |
| [stage-7-profit.md](stage-7-profit.md) | Fixed-seed 365-day result, no-op control, dead-end analysis. |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, v1/v2 status decisions, NEW findings, exact file/symbol fixes. |

## Headline probe results (`seed: '1'`)

| Checkpoint | Result |
|---|---|
| Opening (day 1) | cash 10,000,000¢; NAV 26,586,000¢; one field `F-001` (40 ac) |
| Registered fish tools | `build_fish_pond`, `stock_fish_pond`, `harvest_fish_pond`, `sell_fish` (M/A/E); `get_fish_pond_status` (*), `manage_fish_pond` (M/A/E), `advance_aquaculture_night` (N) |
| `get_enterprise_status` keys | `diversified`, `energyEconomics`, `decommissionLiabilityCents`, `offerings` — no aquaculture |
| `get_profit_levers` | pond lever present (`id: 'pond'`, `tool: 'build_fish_pond'`); observation top-4 never shows it |
| `build_fish_pond {fieldId:'F-001',acres:1}` | `OK`, `{acres:1, pondId:'POND-0-1', enablingTool:'stock_fish_pond'}`; NAV unchanged; cash -400,000¢; structure resale 400,000¢ |
| `stock_fish_pond {pondId, fingerlings:100}` | `OK`; cash -30,000¢; health/survival 100% |
| Day 121 status (cared every 3 days) | 120 growth days, harvest-ready, health 100%, survival 52.6% |
| Day 121 status (no care) | 120 growth days, harvest-ready, health 30%, survival 40% |
| Harvest (day 125) | work order `WO-FISH-POND-0-1-0-125` marked complete; 77 lb (care) / 60 lb (no care); **0 ledger postings** |
| `sell_fish` | cared: 13,860¢; uncared: 10,800¢; cash posts |
| Two same-year harvests | lot ids `FISH-POND-0-1-0-121` and `FISH-POND-0-1-0-241` — distinct |
| `advance_aquaculture_night` at night | `PHASE_NOT_ALLOWED` |
| Full-year score (care) | NAV 21,142,163¢; profit **-5,443,837¢** |
| Full-year score (no care) | profit -5,446,897¢ |
| No-op control, same seed | profit -5,408,987¢ |

Runtime note: all probes advanced the clock only through public `end_phase` / `end_day` calls with `reflectionPhase` handling; no harness errors were observed. The economics and wiring residuals, not crashes, are what block agent readiness.
