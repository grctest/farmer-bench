# Stage 2 — Split

**Works (source-verified).** `patronageSplitCents(total, cashPct = PATRONAGE_CASH_PCT)` (`src/farmbench/engine/coop.ts:70-86`) rounds the cash leg and assigns the remainder to equity; with `PATRONAGE_CASH_PCT = 0.5` (`:14`) a 101-cent distribution becomes 51 cash / 50 equity, never straying from the published 50/50 policy.

Two live callers use the same constant:

1. Night path: `patronageNight` calls `patronageSplitCents(totalPatronage, PATRONAGE_CASH_PCT)` (`src/farmbench/engine/finance/transfers-night.ts:14,65-67`).
2. Delivery path: `deliver_to_coop` calls `patronageSplitCents(...)` (`src/farmbench/tools/registry/community.ts:34,593`).

`patronageCents` prices volume from `COOP_PATRONAGE_CENTS_PER_BU` (`coop.ts:22-23,88-100`), and `coopPatronageCents` (`coop-system.ts:45-50`) is the single authority both callers use. Callers cannot inject a private rate or cash share: the tool schemas expose no such argument, and the helper validates both inputs.

**Broken / missing.** Nothing in the narrow split stage. The suspected "advisory calculator never called by posting" seam is **resolved**: `patronageSplitCents` has two live callers and the Night caller posts both legs (stage 4).

**Fix.** None required. Keep `PATRONAGE_CASH_PCT` as the sole authority; if a future tool needs a split, route it through `patronageSplitCents` rather than recomputing.

Grounding: `lat.md/community-welfare.md#Cooperatives` (5c/bu, half cash), `lat.md/finance.md`.
