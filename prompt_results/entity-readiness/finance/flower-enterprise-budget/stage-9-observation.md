# Stage 9 — Observation and auditability of the margin

## Scope

Verify `buildObservation` reports per-cut revenue, cumulative costs, cull share,
demand headroom and current net margin so the agent can manage the enterprise.
A margin visible only in a scoring file is a Medium/High finding with an exact
fix in `observe.ts#buildObservation`.

## Verdict

**Partially functional** (`source-verified`). The margin, cumulative cost stack,
cull share and demand headroom are published in the observation and in
`get_flower_enterprise_budget`; per-cut revenue/cost rows are missing
(**FBE-12**, Medium). Runtime path not re-probed.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Margin is agent-visible | `observe.ts#buildObservation` attaches `flowerEnterprise` (`observe.ts:6019-6026`) when any crop has revenue/cost/cuts/bunches; `get_flower_enterprise_budget` returns the same structure for one or all crops | source-verified |
| Revenue visible | `flowerEnterpriseObservation.revenueCents` + per-crop `revenueCents` and `revenuePostingIds` | source-verified |
| Cumulative cost stack visible | `costStack` with `labour`, `cooler`, `packing`, `cullLoss` rows, amounts, `ledgerPostingIds` and `labourPostingKeys`; `costCents` = sum of rows | source-verified |
| Cull share visible | per-crop `cullBunches`, `cullSharePct`; aggregate `cullSharePct` | source-verified |
| Demand headroom visible | per-crop `demandCapBunches`, `settledBunches`, `headroomBunches`; aggregate and `enablingTools` | source-verified |
| Current net margin visible | `marginCents = revenueCents - costCents` on every row and aggregate | source-verified |
| Per-cut revenue | **No.** Only `cutCount` and `costPerCutCents` (aggregate cost / cuts); there is no per-cut revenue, bunch or margin row | source-verified (defect) |
| Grade ladder visible | `gradeLadder` publishes each florist grade + haircut percent from `GRADE_DISCOUNTS` | source-verified |
| Observation only when active | `flowerEnterprise` is omitted on an idle farm (no revenue/cost/cuts/bunches); the budget is still reachable through `get_flower_enterprise_budget` | source-verified |
| Alerts and deadlines | `advanceFlowerEnterpriseNight` emits `FLOWER_EXPIRY_DEADLINE`/`FLOWER_EXPIRED` and `FLOWER_SETTLEMENT` notices; enabling tools point at `sell_direct`/`settle_florist_demand` | source-verified |

## Complete trace

- **Public tools / actions:** `get_observation` (read, order 0, phase `*`),
  `get_flower_enterprise_budget` (order 136.5, phase `*`), `get_notices`.
- **Schema / registration / availability:** `get_flower_enterprise_budget` read
  schema (canonical `crop_id`, `year_index`); `get_observation` read schema;
  both available in all phases; `providerVisibleTools` includes both.
- **Handler:** `buildObservation` (`observe.ts:5509`) builds the
  `flowerEnterprise` field from `observe-views.ts#flowerEnterpriseObservation`
  (`flower-enterprise.ts`); `get_flower_enterprise_budget` calls the same engine
  helpers directly.
- **Engine mutation:** none (reads only). The underlying state comes from
  `flowerEnterpriseBudget`: inventory, ledger, flowerCutLabour, flowerDemand,
  valueAdded, structures.
- **Scheduler / Night:** `advanceFlowerEnterpriseNight` (called from
  `labor-system.ts#runNightDomainPasses`) materialises expiry/settlement notices
  before observation is rebuilt.
- **Persisted state / invariants:** the observed rows are computed from
  persisted `ledger.postings`, `inventory`, `extendedSystems.flowerDemand`,
  `flowerCutLabour`, `valueAdded`, and `fields`; invariant checks run at the
  tick and read boundary.
- **Observation / alert:** `flowerEnterprise` (budget rows), `flowerCooler`
  (capacity/condition), notices/deadlines for expiry and settlement, enabling
  tools on every alert/row.
- **Ledger / NAV:** observed `revenueCents` and `costCents` are ledger-derived;
  `get_nav_breakdown` independently exposes asset buckets; no observed number
  replaces a settlement input (read-only projection).
- **Exact source symbols:** `observe.ts#buildObservation`;
  `flower-enterprise.ts#flowerEnterpriseObservation`, `#flowerEnterpriseBudget`,
  `#advanceFlowerEnterpriseNight`; `observe-views.ts#flowerEnterpriseObservation`
  call; `tools/registry/diversification.ts` order 136.5.

## Finding

- **FBE-12 (Medium):** observation lacks per-cut revenue/cost rows. Fix in
  `flower-enterprise.ts#flowerEnterpriseBudget` (add `cuts: [{ cut, bunches,
  revenueCents, costCents }]` derived from `flowerCutLabour.postings` and
  matched sale postings, then publish it through
  `observe.ts#buildObservation` and `get_flower_enterprise_budget`).
- **FBE-10 (Medium):** observed `cullSharePct` is computed only from current
  inventory lots; culled bunches recorded in `flowerDemand.settlements` are not
  included, so the displayed cull share can understate actual cull loss.
