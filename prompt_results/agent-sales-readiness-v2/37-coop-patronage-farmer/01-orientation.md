# Stage 1 — Orientation

*Do observation and finance reads expose membership, equity balance and
patronage due before the agent acts?*

## Design intent

- `lat.md/community-welfare.md#Cooperatives` (`lat.md/community-welfare.md:31`)
  makes membership, equity, capital calls and failure explicit member state.
- `lat.md/finance-night.md#Transfers and compliance` and
  `lat.md/finance.md#Night settlement` describe patronage as a day-365 Night
  settlement on delivered bushels.
- `lat.md/tool-catalog.md:13` says the observe registry exposes live
  co-op-equity status.

## Source-verified

| Read | File/symbol | What it returns |
|---|---|---|
| Non-member status | `src/farmbench/tools/registry/observe.ts#get_coop_status` (line 1641) | `{member:false, reason, enablingTool:'join_coop'}` |
| Member status | `src/farmbench/tools/registry/observe.ts#get_coop_status` | equity, haircut value, shares, cash patronage, capital-call total, last patronage year |
| EQUITY read | `src/farmbench/tools/registry/finance.ts#get_coop_equity` (line 2190) | `valueCents`, `equityCents`, `haircutPct`, `shares`, departure cooldown |
| Observation block | `src/farmbench/engine/observe.ts#buildObservation` (coop block, line 6314) | equity, haircut value, shares, capital call, **patronageDueCents**, delivered/patronized bushels, standing, band, terms multiplier, enabling tool, prerequisite |
| Upcoming obligations | `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems` (`PAYABLE_SCHEDULED_KINDS` line 52) | `coop_capital_call` scheduled items and defaulted-call payables |
| Dispatcher availability | `src/farmbench/tools/registry.ts` (lines 169, 203) | `financeToolEntries` + `communityToolEntries` include every co-op action |

`patronageDueCents` is computed by
`src/farmbench/engine/finance/transfers-night.ts#patronageDueCents` (line 67),
which reuses the same `coopPatronageCents` rate the year-end settlement uses, so
the read and the payer cannot disagree.

## Runtime-probed (`--seed 1`)

`run/probe-coop-season.output.txt`:

- Before joining: `get_coop_status` returned
  `{"member":false,"reason":"farm holds no co-op membership","enablingTool":"join_coop"}`.
- `get_observation` had **no** `coop` block before membership (correct — no
  phantom zero-balance membership).
- All 9 co-op tools reported `available: true` in the dispatcher's
  `availableTools` list.
- After `join_coop`: `get_coop_status` returned `equityCents: 100000`,
  `equityValueCents: 85000`, `haircutPct: 0.15`, `membershipShares: 1`.
- After delivering 5,000 bu (`deliver_to_coop`): the observation block reported
  `deliveredBushels: 5000`, `patronizedBushels: 0`, `patronageDueCents: 25000`,
  `standing: 61`, `enablingTool: "deliver_to_coop"`.

## What works

- Membership, equity balance, haircut value, standing and patronage due are all
  observable before the sale through `get_observation` and finance/obligation
  reads.
- Non-members get a clean "not a member" answer with the enabling tool rather
  than fake zeros.

## What is broken or missing for an agent

1. **`get_coop_status` omits patronage due and delivery/standing state.**
   The dedicated co-op status tool returns equity, shares, cash patronage,
   `capitalCallCents` and `lastPatronageYearIndex`, but **not**
   `patronageDueCents`, `deliveredBushels`, `patronizedBushels`, `standing` or
   `cooldownDaysRemaining`. An agent that calls the obvious tool
   (`get_coop_status`) cannot see what the year-end settlement still owes it;
   it must call `get_observation` instead.
   *Fix:* give `get_coop_status` the same derived fields as the observation
   `coop` block (extract one `coopStatusView(state)` helper and call it from
   both).

2. **The delivery premium threshold is not surfaced before delivery.**
   `get_observation` exposes `standing` and `band` but not the published
   premium band/threshold or whether the premium currently applies.
   `deliver_to_coop` only reports `premiumEligible`, `premiumPct` and
   `premiumCents` in its *result*.
   *Fix:* add `premiumThresholdBand: COOP_PREMIUM_NEIGHBOUR_BAND`,
   `premiumThresholdStanding: COOP_PREMIUM_MIN_NEIGHBOUR_STANDING` and a
   pre-computed `premiumEligible` to the observation `coop` block.

## Fix summary

| Severity | Location | Fix |
|---|---|---|
| P3 | `src/farmbench/tools/registry/observe.ts#get_coop_status` | Return the same derived co-op fields as the observation block (`patronageDueCents`, delivered/patronized bushels, standing, cooldown) |
| P3 | `src/farmbench/engine/observe.ts#buildObservation` coop block | Add premium threshold band/standing and `premiumEligible` before the sale |
