# Stage 6 - Replant squeeze

Lens: does the final squeeze leave a real, time-bounded replant decision with
yield consequences? Evidence **source-verified**; no runtime probe.

## What works

- `replant_squeeze` is a first-class incident playbook
  (`emergency-response.ts` lines ~137-154): actions `get_replant_advice`
  (600c), `order_seed` (2,200c), `replant_field` (3,200c), 10,000 cents/day
  unmitigated loss and a 3-day deadline.
- `order_seed` mints a `seed-replant-<year>-<day>-<crop>` lot of
  `REPLANT_SEED_UNITS` (100 kg) valued at the action cost
  (`applyPlaybookAssetEffect` lines ~197-218); `replant_field` resets a failed
  stand with `REPLANT_YIELD_FACTOR` 0.85 on both `cumulativeQuality` and
  `populationFactor` (lines ~219-256).
- Three of the five campaigns end with `replant_squeeze`
  (`hail_replant_squeeze`, `wind_hail_flood_replant`, `wind_derecho_chain`);
  `derecho_recovery` and `wet_spring_chain` do not, so the previous report's
  "the campaign's final step is the squeeze" is only true for some campaigns.
- Replant feasibility helpers exist and are agent-reachable: the read-only
  `get_replant_advice` **tool** (`tools/registry/observability.ts` lines
  ~2731-2813, order 1.95, phase `*`) returns crusting loss, population versus
  trigger, `replantFeasible`, `hailReplantRecommended` and the persisted target
  from `timing-curves.ts#REPLANT_TRIGGERS`/`#replantFeasibleForDay`. It is a
  different thing from the incident **action** of the same id (see gaps).

## Re-audit status

- Previous Low "seed and replant costs fixed regardless of acres/crop; no seed-lot check" - **still present**, and the no-seed-lot side is worse than
  recorded: replanting does not require a seed lot at all, and if one exists
  it deducts 100 kg from **every** `seed-replant-*` lot with quantity > 0
  (lines ~242-246).
- The prompt's "M2 replant pricing now has named seed/yield constants" is not a
  change in this folder's numbering: `REPLANT_SEED_UNITS` and
  `REPLANT_YIELD_FACTOR` were already cited in the previous report, and the
  fixed-price concern is unchanged.

## Gaps for an agent

- Paying for a no-op: `respondToIncident` charges `replant_field` before the
  effect, and with no failed stand the effect returns state unchanged
  (`emergency-response.ts` lines ~219-224, charge at ~503-523).
- Free replant: no seed lot is required, so the 3,200c action can reset a stand
  without the 2,200c `order_seed`.
- Wrong target: `order_seed` defaults to `corn` when no stand is failed
  (lines ~198-200) and both actions pick the **first** failed field, which can
  differ from the field the seed was ordered for.
- No agronomic bound: `replant_field` never consults the crop's final planting
  deadline, GDD feasibility or `REPLANT_TRIGGERS`; an agent can "replant" on the
  last day of the season with no warning, and the incident deadline only bounds
  the loss charge, not the decision's viability.
- `get_replant_advice` as an incident action produces no economics payload,
  even though a read-only tool of the same name does return feasibility
  (`observability.ts` lines ~2731-2813); the agent must know to call the tool
  instead of the playbook step it was offered (N9).

## Fix

Resolve one target field before charging and refuse with a predicate code when
none is failed; require and consume exactly the matching `seed-<crop>` lot for
that field; return `replantFeasibleForDay`, remaining GDD and the final
planting deadline in the action data; price the seed and replant costs from
acres.

## Verdict

**Partially functional**: a time-bounded, priced decision exists, but its
gates are missing and it can charge for nothing.
