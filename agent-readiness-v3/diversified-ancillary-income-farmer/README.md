# Agent readiness review v3 — the diversified / ancillary-income farmer

This folder re-audits whether an AI agent running **only** non-traditional enterprises — agritourism, field-to-energy (solar/wind), biogas/digester and digestate, off-farm work and custom work — can complete a profitable 365-day season through FarmBench's public tool surface. It is a fresh re-derivation against the current source tree, not a copy of the v1 (`agent-readiness/`) or v2 (`agent-readiness-v2/`) audits. Intent comes from the non-test `lat.md/` graph plus the root `README.md`; every claim is re-verified against current source and fixed-seed dispatcher probes. No live model provider was used.

## Scope

- **In scope:** the four-phase / 365-day clock, the public tool registry and dispatcher, the diversified enterprise tools, ancillary/custom-work recording and caps, the non-crop insurance gate, energy fields stopping cropping, structures/NAV and forced-liquidation haircuts, digestate's soil path, observation/discovery surfaces, and the dominance/cap guards.
- **Out of scope:** maximizing crop/animal output, the farmer's home life and succession. Herd size and field availability matter only as digester/energy gates. Ancillary work is audited as a priced farm operation, not a life story.

## Method

1. Read all non-test `lat.md/*.md` docs plus root `README.md` (excluded `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`); read `CHANGELOG.md` and `agent-readiness/implementation-status.md` for the fix state.
2. Read the v1 and v2 audit folders for reference only; re-derived every finding from current source with fresh line citations.
3. Adopted an agent's perspective: `createRun({ seed: '1' })` → `createSession` → `invokeTool` directly, advancing with `end_phase`/`end_day`, **no live model provider**.
4. Seed-1 probes run: (a) day-1 orientation and no-site/no-policy edge codes; (b) insurance enrollment + agritourism season/head/owner-hour gates at day 151; (c) per-day capacity cap, digester gate, custom-offer/ancillary settlement; (d) cash-injected field-to-energy conversion with NAV/obligation/structure/settlement assertions; (e) cash+herd-injected digester, biogas settlement and digestate soil path; (f) a full 365-day diversified year scored with `scoreFarmRun`. Probes used absolute imports and `/workspace/.tools/bun` per the shared brief.

Citations use `lat.md/<file>#<Section>` and `src/<path>:<line>` against the current tree.

## Bottom line (fresh)

The diversification layer is now **registered, reachable and functionally wired end-to-end**, and a fixed-seed diversified year is **profitable**: opening NAV 26,586,000¢ → terminal 31,801,753¢, **+5,215,753¢ (+$52.2k), `profitable: true`, `outcome: completed`**. The probe logged 40 successful agritourism events, 1,095 `OK` ancillary calls, zero false failures and zero 3-strike locks.

Most of v1/v2's blockers were closed by the post-v2 remediation pass and are **FIXED and verified**: the >20-head agritourism gate now reads the enrolled non-crop policy (DA-1); capped ancillary work still posts real cash and returns `OK` (DA-3); the decommission liability is posted to `accounts_payable` and now flows into both NAV bases (DA-4, NAV portion); all priced ancillary helpers and the custom-offer table are wired with a real `post_custom_offer` tool and a dominance notice (DA-5); enabling tools, non-crop status, diversified observation and renewal deadlines are present (DA-6, DA-8, DA-10); and agritourism now has per-day head/owner-hour caps plus an informative digester gate with a power check (DA-7, mostly).

What **still breaks or limits** an agent: the capital enterprises remain strategically dead for a one-year attempt — solar conversion returns `INSUFFICIENT_FUNDS` on seed 1 and, with cash injected, carries a 7.5-year payback and a **−13,200,000¢ one-year NAV delta**; the digester is `SCALE_NOT_MET` on seed 1 and NAV-destructive even when built (−2,000,000¢). Diversified levers still never reach the 4-slot observation window at season start (DA-9 residual), and the power precondition on `build_digester` names a misleading enabling tool (NEW-1). These residuals are calibration/discoverability issues, not crashes: the loop completes and pays.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| DA-1 | Critical | FIXED | Agritourism >20-head gate now reads enrolled `noncrop_policy:` applications via `nonCropCoverageForAgritourism`; crop policy alone no longer unlocks it. |
| DA-2 | Critical | FIXED | RMA-derived premiums and non-positive Night-premium skip remain in place; no zero-premium crash. |
| DA-3 | High | FIXED | Capped/loss-making ancillary work posts real cash, enforces the cap cumulatively and always returns `OK`; 0 false failures. |
| DA-4 | High | still-open (mostly fixed) | Decommission liability now posted to `accounts_payable` and in NAV; payback/navDelta published; no-sites code fixed. Energy still unaffordable (−13.2M¢ one-year NAV, 7.5-yr payback). |
| DA-5 | High | FIXED | `ownerHourConflict`, `offFarmWageCents`, `customWorkMarginCents`, `customWorkLateLiabilityCents` all wired; `post_custom_offer` writes the offer/licence table; dominance emits a high-severity notice. |
| DA-9 | Medium | still-open (partial fix) | Relevance sort added, but diversified levers still never enter the 4-slot observation window; no `diversified` data before the first diversified tool call. |
| DA-6 | Medium | FIXED | `INSURANCE_REQUIRED` names `enroll_non_crop_policy`; `get_non_crop_insurance` reads enrolled policy; diversified observation block present. |
| DA-7 | Medium | still-open (mostly fixed) | Informative `SCALE_NOT_MET`, per-day head/owner-hour caps and a power check added; digester still NAV-destructive and the power enabling tool is misleading (NEW-1). |
| DA-10 | Low | FIXED | `insurance_non_crop_renewal` deadline emitted with `enablingTool: 'enroll_non_crop_policy'`. |
| DA-8 | Low | FIXED | No-sites settlement now `NO_ENERGY_SITES`; `focus` advertised via merged fallback keys. |
| NEW-1 | Medium | NEW | `build_digester` power precondition names `report_grid_outage` (reports an outage) instead of the restoring tool `buy_automation` + `refuel`. |
| NEW-2 | Low | NEW | `ancillary-income.ts:1` still carries the stale `@intentional-unwired` marker after the helpers were wired. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation — `get_enterprise_status`, `get_non_crop_insurance`, `get_upcoming_obligations`, `get_nav_breakdown`, `get_profit_levers`, observation |
| [stage-2-agritourism.md](stage-2-agritourism.md) | Agritourism — offerings, season/head gates, non-crop insurance gate, labour postings, standing-scaled gross |
| [stage-3-field-to-energy.md](stage-3-field-to-energy.md) | Field-to-energy — conversion, `energyUse` stopping crops, structures/NAV, decommission liability, annual settlement |
| [stage-4-biogas.md](stage-4-biogas.md) | Biogas — `build_digester` herd gate, `settle_biogas_revenue`, `apply_digestate` through the soil nutrient path |
| [stage-5-ancillary-custom-work.md](stage-5-ancillary-custom-work.md) | Ancillary/custom work — cumulative phase caps, owner-hour conflicts, dominance guard, margin and late liability |
| [stage-6-monetization-and-nav.md](stage-6-monetization-and-nav.md) | Monetization and NAV — cash posting, structures in NAV and haircuts, decommission liability, reconciliation |
| [stage-7-profit.md](stage-7-profit.md) | Profit — fixed-seed 365-day diversified result vs the guards |
| [findings-and-fixes.md](findings-and-fixes.md) | Consolidated severity-ranked findings with v1/v2 status, evidence and exact fixes |

## Severity legend

- **Critical** — makes a documented core action unusable, or crashes/blocks the run before scoring.
- **High** — blocks a competent agent trying to run a profitable diversified year, or silently misreports core results.
- **Medium** — a survivable gap: undiscoverable surface, misleading status, dead-end or unpriced mechanic.
- **Low** — polish: misleading codes, stale markers, missing discoverability detail, cosmetic drift.
