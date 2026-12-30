# Stage 8 — Profit (365-day reconciliation, repeatability)

Question: can a fixed-seed 365-day layer and/or broiler cycle be reconciled to
cash, receivables, inventory and NAV, and repeated, without harness faults?

## Stage verdict

**Partially functional (source-derived arithmetic; no runtime probe)**

- **Layer enterprise**: technically complete, economically strongly positive
  under the model's (partial) cost structure — ~+3.83k USD/yr per 60 hens
  unregistered, ~+3.33k USD/yr registered. This is **not** persona-proof: no
  fixed-seed dispatcher run was executed.
- **Broiler enterprise**: technically complete but **structurally
  loss-making** at catalog prices (−2,000 c per 300-head batch at optimal
  slaughter) — F-03.
- **Second cycle**: layer repeat works; a new flock repeats the same margin
  (the registered age clock does not reset per flock; a new flock restarts the
  126-day rearing clock).

## Model statement (recorded per prompt protocol)

| Field | Value |
|---|---|
| Seed | 7 (fixed; the arithmetic has no stochastic term) |
| Ruleset | default |
| Opening scenario | default opening state (no livestock, no structures) |
| Horizon | 365 days = year 0 day 1 → year 1 day 1 |
| Prices | catalog: eggs 320 c/dozen, spent-hens 150 c/head, meat-chicken 130 c/lb, layer 350 c/head, broiler 400 c/head, feed 38 c/kg (layer), ~50 c/kg (broiler), 30 c/kg nominal |
| Cost model | feed + purchase + starter + optional chores/vet/predation only; **no housing capital, no housing upkeep, no owner wage** |

## Layer cycle reconciliation (60 hens, 365 days)

| Line | Unregistered | Registered (`register` + `light 14`) |
|---|---|---|
| Per-head daily eggs (year avg) | 0.850 | 0.764 |
| Eggs / yr | 18,615 | 16,734 |
| Egg revenue (c) | 496,400 | 446,235 |
| Purchase 60 × 350 | −21,000 | −21,000 |
| Starter feed (19.8 kg × 30) | −594 | −594 |
| Feed (60 × 0.11 × 365 = 2,409 kg × 38) | −91,542 | −91,542 |
| Spent hens (60 × 150, optional salvage) | +9,000 | +9,000 |
| **Net before salvage** | **+383,264** | **+333,099** |
| **Net with spent-hen salvage** | **+392,264** | **+342,099** |
| Approx USD (net, no salvage) | +3,833 | +3,331 |

Assumptions: confinement (egg housing premium 1.0), welfare multiplier ≈ 1.0
(a fresh flock without care records), no heat/parasite yield penalty modelled
(`yieldMultiplier ≈ 1`), mortality ≈ 0.0002/day (≈ 4 head/yr; the arithmetic
above ignores its small revenue effect). Seed 7 is irrelevant because no
stochastic term is used. **These are source-derived numbers, not a runtime
result.**

Cash/NAV reconciliation (conceptually, per the source):

- `cash` starts at the opening balance, −21,000 − 594 − 91,542 + 496,400;
- `inventory` holds any uncollected egg lots at book value (320/12 per egg);
- `livestock` (NAV) carries the herd `valueCents` (written down by mortality and
  by `collect`? no — collection does not touch herd value; the herd value is
  written down by sales/processing of head);
- `receivables` not used for egg sales on the `sell_product` path;
- each sale posts `postLedgerEntry` once; no double-posting in source.

## Broiler cycle reconciliation (300 head, one grow-out)

Growth in the tick: 0.11 kg/head/day feed, gain capped at 0.06 kg/day
(`COHORT_DAILY_GAIN_KG.broiler`) until 3.5 kg; weight at day d = 0.04 + 0.06·d;
maturity gate needs age ≥ 49 and ≥ 0.9×3.5 = 3.15 kg → reached at d ≈ 52.

| Slaughter day | Weight (kg) | Meat revenue (c) | Feed (c) | Purchase + starter (c) | Net (c) |
|---|---|---|---|---|---|
| 49 (gate fails: 2.98 kg) | 2.98 | 184,479 | 80,850 | 122,970 | −19,341 |
| 52 (first legal) | 3.16 | 195,622 | 85,800 | 122,970 | **−13,148** |
| 55 | 3.34 | 206,765 | 90,750 | 122,970 | −6,955 |
| 58 (3.5 kg optimum) | 3.50 | 216,670 | 95,700 | 122,970 | **−2,000** |
| 63 (grow-out end) | 3.50 | 216,670 | 103,950 | 122,970 | −10,250 |

Revenue basis: `head × kg × 0.72 dressing × 2.20462 × 130 c/lb × grade multiplier`
(grade A = 1.0; FCR at 3.5 kg = 2.088 < 2.2 so grade A holds). The batch is
loss-making at every legal slaughter day. **F-03 (High)** — the broiler leg of
the persona cannot turn a profit at catalog prices.

Second broiler cycle: after `process_livestock` the herd row is kept (head 0,
`poultryCycle` retained), so a repeat is structurally possible; it repeats the
same negative margin unless the agent hatches its own chicks (hatchery cost
~141 c/chick + 63 d feed; the same revenue — still negative).

## Repeatability and terminal state

| Check | Source finding |
|---|---|
| Second layer cycle | `manage_livestock sell`/`cull_livestock`/`process_livestock` can clear the flock; a new `buy_livestock` repeats the margin. The registered age clock is per-batch (placement stamp); a fresh flock starts a fresh batch. |
| Second broiler cycle | herd row with `poultryCycle` survives a zero-head sale (`animal-care.ts` BR-18 handling, `send_to_processing` keeps the row); a new `placeChicks` restarts `daysSinceBirth` |
| Year boundary | clock advances to year 1 day 1 with phase morning (`clock.ts`); batch placement stamps carry `yearIndex`, and `ageDays` uses yearIndex×365; no reset of accumulated state |
| Invariants | `assertPoultryState` and `assertPredationState` are registered in the invariant hub; bucket consistency enforced |
| Harness faults | none observed in source paths (no throws on valid inputs); no runtime probe |

## Profit-derived findings

- **F-01 (High)**: registered layer program loses ~12% revenue; never register
  for profit.
- **F-02 (High)**: molt is net-negative (cost 2500 + 45 d at 15% + no age reset).
- **F-03 (High)**: broiler grow-out is loss-making at catalog prices.
- **F-05 (Medium)**: housing capital and `housingCostCentsPerHeadDay` are never
  charged, so the layer margin is overstated by the model relative to its own
  published housing guide (2 c/head/day confinement ⇒ 43,800 c/yr for 60 hens
  would cut the layer net by ~11%).
