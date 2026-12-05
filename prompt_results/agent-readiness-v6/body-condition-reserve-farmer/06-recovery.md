# 66 Stage 6 — Recovery (rebuild reserves, winter top-up, forage budget/alerts, rebound)

## Evidence matrix

| Item | Evidence | File:symbol |
|---|---|---|
| Tool/schema | `manage_livestock action=feed`, `manage_water`, `manage_forage action=budget\|status\|schedule\|test` (field_work M/A/E) | `registry-livestock.ts:489,2000`; `tools/registry-work-order-forage.ts:34-379` |
| Registration | Forage single entry order 24.85 in registry | `tools/registry.ts:113,154` |
| Handler | Feed/water as 03. Forage budget: `setForageBudget(state,targetHeadDays,note,clock)` validates safe-integer ≤ MAX, stores budget seam, returns closure view (cost 0 at set time) | `engine/forage.ts#setForageBudget:1385-1440` |
| Mutation | Night `advanceForageNight→applyForageBudgetClosure`: if shortfall>0, buys emergency hay/silage at nominal 30c/kg, posts `inventory` debit/`cash` credit, adds lots `FORAGE_EMERGENCY_FEED_LOT_PREFIX<year>`, notice `FORAGE_FEED_COVER_SHORTFALL`. **Guard: if notice id for this year exists → return unchanged** (once/year). **No cash-sufficiency check before posting** | `engine/forage.ts#applyForageBudgetClosure:599-677` |
| Night caller | `advanceForageNight` in labor-system Night pass (always, seam-guarded); winter tick top-up `topUpWinterReserve` moves stored hay/silage into herd reserve shortfall | `engine/labor-system.ts:833`; `engine/livestock-tick.ts:1310-1337`; `engine/livestock-nutrition.ts#topUpWinterReserve:1032` |
| State | Forage seam {fields,lots,tests,budget}; emergency lots in global inventory; herd `feedReserveKg` after tick top-up | as above |
| Observation | `manage_forage status`: windrows, lots, `availableKg, coverDays, emergencyFeedLots[], budget, budgetClosure{shortfall,emergencyKg/Cost}, alerts[]`; `forageAlerts` also in observation views; reserve alerts in herdStatus (01) | `registry-work-order-forage.ts:261-372`; `engine/forage.ts#forageAlerts:1595`, `#forageCoverDays:1462`; `observe-views.ts:2680,3401` |
| Ledger/NAV | Emergency buy posts balanced inventory/cash; cash recomputed from ledger (may go negative — no affordability gate); feed expense books later at consumption (03) | `forage.ts:614-659` |
| Evidence class | source-verified | — |
| Gate verdict | **Partial — cash-blind once/year Night buy** | below |

Rebound: after top-up, next tick sufficiency=1 (04) → `conditionDrift`
+0.02 base (+0.02 more if health>0.85) and production restored; tracked
history shows rising trend via `bcsTrend`. Recovery is real but slow
(+0.04/day max drift ⇒ ~25 nights per condition point from drift alone;
weight-based score also moves with gain). No instant condition restoration
tool exists — by design, note for persona expectations.

## Gates

- **Exposed/Reachable: Pass** — budget/status/feed/water all public.
- **Executed: Partial** — budget intent reaches Night purchase; but purchase
  fires on first shortfall Night only, and regardless of cash.
- **Effective: Partial** — emergency lots reach herds via winter top-up tick
  (hay/silage species rations); later same-year shortfalls get nothing.
- **Observable/recoverable: Pass/Partial** — closure + alerts disclose
  shortfall kg/cost before/after; cash-blindness not disclosed (no
  `cashAfterCents`/affordability field).
- **Settled/durable: Partial** — posting balanced, lot ids unique per year
  (`uniqueNoticeId`); negative cash can persist to bankruptcy gates.
- **Repeatable: Partial** — across years yes; within year no.

Finding → **66-M2** (forage Night buy cash-blind + once-per-year guard).
