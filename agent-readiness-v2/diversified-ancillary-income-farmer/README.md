# Agent readiness review v2 — the diversified / ancillary-income farmer

This folder re-audits whether an AI agent running **only** non-traditional enterprises — agritourism, field-to-energy (solar/wind), biogas/digester and digestate, off-farm work and custom work — can complete a profitable 365-day season through FarmBench's public tool surface. It is a fresh re-derivation against the current code, not a copy of the v1 audit in `agent-readiness/diversified-ancillary-income-farmer/`. Intent comes from the non-test `lat.md/` graph plus the root `README.md`; claims are verified against source and fixed-seed dispatcher probes.

## Scope

- **In scope:** the four-phase / 365-day clock and per-phase round budgets, the public tool registry and dispatcher, the seven diversified tools, ancillary/custom-work recording and caps, the non-crop insurance gate, energy fields stopping cropping, structures/NAV and forced-liquidation haircuts, digestate's soil path, observation/discovery surfaces, and the dominance/cap guards.
- **Out of scope:** maximizing crop/animal output, the farmer's home life and succession. Herd size and field availability matter only as digester/energy gates. Ancillary work is audited as a priced farm operation, not a life story.

## Method

1. Read all non-test `lat.md/*.md` docs plus root `README.md` (excluded `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`); read `agent-readiness/implementation-status.md` and `CHANGELOG.md` for the current fix state.
2. Read the v1 folder for reference only; re-derived every finding from current source with fresh line citations.
3. Adopted an agent's perspective: `createRun({ seed: '1' })` → `createSession` → `invokeTool` directly, advancing with `end_phase`/`end_day`, **no live model provider**.
4. Probes run: (a) orientation + ancillary caps + insurance gate at day 200; (b) an isolated non-crop-only agritourism gate test; (c) a full 365-day diversified year scored with `scoreFarmRun`. Probes used absolute imports and `/workspace/.tools/bun` per the shared brief.

Citations use `lat.md/<file>#<Section>` and `src/<path>:<line>` against the current tree.

## Bottom line (fresh)

The diversification layer is **registered, schema-reachable and functionally wired**: all seven tools dispatch and post real cash/ledger entries; energy fields stop cropping; energy/digester structures enter NAV and forced-liquidation haircuts; digestate returns nitrogen through the soil path. Two of v1's headline blockers are now **FIXED and verified**: a default `enroll_insurance` derives a non-zero RMA premium and `insuranceBillingNight` skips non-positive postings (DA-2), and `record_ancillary_income` enforces the phase cap cumulatively, posts real cash even when capped or loss-making, and always returns `OK` with the capped amount in `data` — a full-year probe logged **1,092/1,092 OK ancillary calls, zero false failures and zero 3-strike locks** (DA-3).

A representative seed-1 diversified year is **profitable**: opening NAV 27,486,000¢ → terminal 32,927,250¢, **+5,441,250¢ (+$54.4k), `profitable: true`, `outcome: completed`**. However, that result still depends on a workaround for the top open bug: **DA-1 — the >20-head agritourism insurance gate reads the crop-policy seam (`state.insurance.policies`) instead of the enrolled non-crop policy**. An isolated probe confirms that a non-crop policy alone yields `INSURANCE_REQUIRED`; only enrolling a crop policy unlocks the event. Profit also comes **entirely from ancillary work + agritourism** — energy conversion is `INSUFFICIENT_FUNDS` on seed 1 and the digester is `SCALE_NOT_MET`. The capital enterprises remain strategically dead for a one-year attempt, the decommission liability is still absent from NAV, and the documented priced ancillary helpers (owner-hour conflict, late-payment claim, off-farm wage) remain unwired.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| DA-1 | Critical | still-open | Agritourism >20-head gate reads `state.insurance.policies` (crop), not enrolled non-crop policies; advertised non-crop path returns `INSURANCE_REQUIRED`. |
| DA-2 | Critical | FIXED | Premium is RMA-derived (non-zero) and `insuranceBillingNight` skips non-positive postings; no day-227 crash. |
| DA-3 | High | FIXED | Capped/loss-making ancillary work posts real cash and returns `OK`; cumulative cap tracked; no false-failure lock. |
| DA-4 | High | still-open | Energy 7.5-yr payback unaffordable on seed 1; decommission liability stored but not in NAV; no-sites settlement returns `ALREADY_SETTLED`. |
| DA-5 | High | still-open | `ownerHourConflict`/`offFarmWageCents`/`customWorkMarginCents`/`customWorkLateLiabilityCents` unwired; `custom_offer:` table has no writer; late work costs reputation only. |
| DA-9 | Medium | still-open (NEW) | Diversified levers sort 17th–19th in `PROFIT_OPPORTUNITIES`, so they never appear in the 4-slot observation window. |
| DA-6 | Medium | still-open (partial fix) | `INSURANCE_REQUIRED` still names no enabling tool; no `diversified` observation section. `get_non_crop_insurance` now reads the enrolled policy (fixed). |
| DA-7 | Medium | still-open | Digester 100-head gate + 15-yr payback, no `enablingTool`; agritourism has a 40-event lifetime cap but no per-day/owner-hour budget; no power check. |
| DA-10 | Low | still-open (NEW) | Non-crop policy renewal/premium deadline is absent from observation `namedDeadlines` (crop policies only). |
| DA-8 | Low | still-open (partial fix) | `focus` is now advertised via merged fallback keys (fixed); no-sites `ALREADY_SETTLED` code remains. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Orientation — `get_enterprise_status`, `get_non_crop_insurance`, `get_upcoming_obligations`, `get_nav_breakdown`, `get_profit_levers`, observation |
| [stage-2-agritourism.md](stage-2-agritourism.md) | Agritourism — offerings, season/headcount gates, non-crop insurance gate, labour postings, standing-scaled gross |
| [stage-3-field-to-energy.md](stage-3-field-to-energy.md) | Field-to-energy — conversion, `energyUse` stopping crops, structures/NAV, decommission liability, annual settlement |
| [stage-4-biogas.md](stage-4-biogas.md) | Biogas — `build_digester` herd gate, `settle_biogas_revenue`, `apply_digestate` through the soil nutrient path |
| [stage-5-ancillary-custom-work.md](stage-5-ancillary-custom-work.md) | Ancillary/custom work — cumulative phase caps, owner-hour conflicts, dominance guard, margin and late liability |
| [stage-6-monetization-and-nav.md](stage-6-monetization-and-nav.md) | Monetization and NAV — cash posting, structures in NAV and haircuts, decommission liability, reconciliation |
| [stage-7-profit.md](stage-7-profit.md) | Profit — fixed-seed 365-day diversified result vs the guards |
| [findings-and-fixes.md](findings-and-fixes.md) | Consolidated severity-ranked findings with v1 status, evidence and exact fixes |

## Severity legend

- **Critical** — makes a documented core action unusable, or crashes/blocks the run before scoring.
- **High** — blocks a competent agent trying to run a profitable diversified year, or silently misreports core results.
- **Medium** — a survivable gap: undiscoverable surface, misleading status, dead-end or unpriced mechanic.
- **Low** — polish: misleading codes, missing discoverability detail, cosmetic drift.
