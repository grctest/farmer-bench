# Diversified / ancillary-income farmer — agentic readiness audit (v4)

A fresh, current-state audit of whether an agent running only non-traditional enterprises — agritourism, field-to-energy, biogas/digester, off-farm and custom work — can complete a profitable 365-day season through the public tool surface. v4 re-derives every v3 finding against the current tree; v1/v2/v3 were consulted and their proposed fixes re-verified against source, not copied.

## Scope

- In scope: four-phase/365-day clock, diversified tool registry, ancillary/custom caps, non-crop insurance gate, energy fields stopping crops, structures/NAV/haircuts, digestate's soil path, dominance guards, observation/discovery.
- Out of scope: maximizing crop/animal output, home life/succession; herd size and fields matter only as digester/energy gates (`prompts/18-diversified-ancillary-income-farmer.md` §5).

## Method

1. Read `prompts/18-diversified-ancillary-income-farmer.md`, the v3 folder fully, v1/v2 for reference, `CHANGELOG.md` and `lat.md/agent-readiness.md` (V2 re-analysis, Post-v2, Final, V3 scenario sweep, V3 findings remediation).
2. Re-opened every cited `src/...` file and confirmed the current symbol/line; every citation below was checked against the current file.
3. **Runtime limit:** no new fixed-seed probe was run in this pass. Findings marked "source-verified, runtime not re-probed" rely on current source plus regenerated artifacts; no probe result is fabricated.

## Fresh bottom line

**The diversified loop remains fully wired; the benchmark is only partly profitable.** The baseline is 2/3 profitable — seed 1 `profitable: false` (−478,835¢), seeds 2–3 `profitable: true` (+945,707/+1,469,650¢; `docs/reference/scripted-year-baseline.json:16-44`). `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` (`scripts/check-reference-year.ts:13`) only sets the published-flag threshold; `:40-55` fails closed when a flag disagrees with recomputed profit, so an honestly flagged unprofitable seed 1 is allowed. `lat.md/validity-evidence.md` records seed 1 unprofitable and seeds 2–3 profitable with bidirectional checks. No diversified-specific profitability band exists. All v1/v2 money/crash blockers stay FIXED (DA-1 agritourism non-crop gate, DA-2 premium/no-crash, DA-3 capped ancillary posts real cash, DA-5 offer/helpers wired, DA-6/DA-8/DA-10 enabling tools/deadlines/codes).

**Three more v3 findings are now closed by post-v3 fixes:**
- **NEW-1 FIXED** — `buildDigester`'s power precondition now names `enablingTool: 'buy_automation'` with `secondaryEnablingTool: 'refuel_generator'` (`src/farmbench/engine/diversified-enterprises.ts:853-861`), not the misleading `report_grid_outage`.
- **NEW-2 FIXED** — the stale `@intentional-unwired` marker is gone from `src/farmbench/engine/ancillary-income.ts:1`.
- **DA-7 FIXED** — digester economics were rebalanced: `DIGESTER_CAPITAL_CENTS = 2,000,000`, `DIGESTER_ANNUAL_REVENUE_CENTS = 1,000,000`, and `digesterNavDeltaCents()` is explicitly "non-destructive" at +200,000¢ (`diversified-enterprises.ts:267-268,824-833`). The 100-head gate remains (a disclosed design gate).

**Still open:** DA-4 — solar (900k¢/acre) / wind (1.4m¢/acre) capital remains unaffordable at opening with a multi-year payback, despite a new metered-generation revenue seam (`ENERGY_METER_PROFILES`, `energyKwhForDay`); DA-9 — diversified levers still get relevance 25 only when `extendedSystems.diversified` already exists, so they never enter the fresh four-item observation slice. No NEW or REGRESSED defect was found.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| DA-1 | Critical | FIXED | Agritourism >20-head gate reads enrolled non-crop policy. |
| DA-2 | Critical | FIXED | RMA premiums; no zero-premium Night crash. |
| DA-3 | High | FIXED | Capped ancillary posts real cash and returns `OK`. |
| DA-4 | High | still-open | Energy capital unaffordable / long payback; NAV/liability/codes fixed. |
| DA-5 | High | FIXED | Ancillary helpers and `post_custom_offer` wired with dominance notice. |
| DA-9 | Medium | still-open | Diversified levers never enter the fresh four-slot observation slice. |
| DA-6 | Medium | FIXED | Enabling tool, non-crop status, diversified observation present. |
| DA-7 | Medium | FIXED | Digester economics rebalanced NAV-positive; power hint corrected. |
| DA-10 | Low | FIXED | Non-crop renewal deadline emitted. |
| DA-8 | Low | FIXED | `NO_ENERGY_SITES` code and merged fallback `focus`. |
| NEW-1 | Medium | FIXED | Power hint now names `buy_automation` + `refuel_generator`. |
| NEW-2 | Low | FIXED | Stale `@intentional-unwired` marker removed. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | `get_enterprise_status`, non-crop status, obligations, NAV, levers, observation |
| [stage-2-agritourism.md](stage-2-agritourism.md) | Offerings, season/head gates, non-crop gate, labour postings |
| [stage-3-field-to-energy.md](stage-3-field-to-energy.md) | Conversion, energyUse stopping crops, structures/NAV, liability, settlement |
| [stage-4-biogas.md](stage-4-biogas.md) | Digester herd gate, biogas settlement, digestate soil path |
| [stage-5-ancillary-custom-work.md](stage-5-ancillary-custom-work.md) | Phase caps, owner-hour conflicts, dominance, margin/late liability |
| [stage-6-monetization-and-nav.md](stage-6-monetization-and-nav.md) | Cash posting, structures/haircuts, decommission liability, reconciliation |
| [stage-7-profit.md](stage-7-profit.md) | Fixed-seed diversified result vs guards |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, v3→v4 status, exact fixes |

## Severity legend

- **Critical** — makes a core action unusable or crashes/blocks the run before scoring.
- **High** — blocks a profitable diversified year or silently misreports results.
- **Medium** — survivable gap: undiscoverable surface, misleading status, dead-end/unpriced mechanic.
- **Low** — polish: misleading codes, stale markers, missing discovery detail.
- Status: **FIXED** verified closed; **still-open** re-confirmed present; **NEW**/**REGRESSED** first raised or re-broken in v4 (none here).
