# Stage 7 — Mitigation payoff

**Question:** under `--seed 1`, compare a stony uncaught-rock year with a clean
year; cash must differ.

**Docs:** [[crops#Crops and soil#Soil#Soil state, stress, and field settlement]],
[[enterprise-economics#Enterprise economics#Varieties and soil grading]],
[[machinery-labor#Machinery, labor, and stores#Acquisition and auctions]],
[[scheduler#Work scheduling#Coverage and zones]].

## What the probes show (seed 1)

No full-year replay was run (compute constraint). The paired probes at the same
seed isolate each arm:

| arm | evidence | cash delta | lot value | downtime |
|---|---|---|---|---|
| whole-field, clean (stone 0) | harvest probe | 0 | 10,923,712 | no |
| whole-field, stony (stone 2), no trap | harvest probe | −42,000 | 8,461,020 | 2 days |
| whole-field, stony (stone 2), trap engaged | harvest probe | 0 | 8,461,020 | no |
| zoned, clean (stone 0) | zone-commit probe | 0 | 5,191,032 | no |
| zoned, stony (stone 3) | zone-commit probe | 0 | 5,191,032 | no |

So **cash differs only on the whole-field path** (−42,000), and even there the
trap does not recover the lot dockage (8,461,020 stays) because the trap only
suppresses rock damage, not stone bruising. On the zoned path cash is
identical, so a "stony year" and a "clean year" settle the same.

## The mitigation inventory

- **Stone picking.** `start_work_order {operation: 'stone_pick'}` is reachable
  (seed-1 dispatcher probe created `WO-001` with status `proposed`). The effect
  removes one class: `applyFieldOperationCompletion`
  (`crop-operations.ts`, lines 2041–2101) and
  `scheduler/zone-commit.ts#applyZoneCompletion` (lines 186–196, final zone
  only). Probe: stone 2 → 1 and NAV +16,000 cents
  (`scoring.ts#environmentalQualityBreakdown`, stone term at line 610).
- **The cost of picking.** A stone picker is 1,500,000 cents new / 787,500 used
  / 33,750 per month lease (`catalog/data/equipment.json`, `stone_picker`), it is
  not in the opening fleet (`starting_fleet`), and no contractor offers it
  (`contractor-capacity.ts#CONTRACTOR_SERVICE_IDS`, lines 27–37). The pass also
  burns diesel, wears the machine and consumes scheduler hours.
- **The rock trap.** Unreachable (F2): no writer of `RockTrapState.engaged`, no
  tool argument, no catalog attachment.

## What is broken

1. **F1** makes the harvest-side payoff zero on the default path.
2. **F2** makes the trap payoff unreachable everywhere.
3. **F11 (Medium): the picking payoff is smaller than its entry cost.** Two
   picks on F-001 recover 32,000c of NAV; the cheapest entry (one month's
   lease) is 33,750c before fuel and hours. Combined with F1 the rational agent
   ignores stone entirely.
4. The persona lens that carries this prompt's name is not a stone probe:
   `src/farmbench/runner/lifecycle-drivers-environmental.ts` line 1265 defines
   `22-stone-bruise-rock-ingestion-farmer` as `herdLens(..., 'herd health +
   value', HEALTHY, WEAK)`, and the committed artifact records its delta as
   418,333c on seed 3. The `fieldLens` that does price stone is
   `soil-class-ceiling-stones-farmer` (lines 818–824), and it varies soil
   N/P/K as well, so it does not isolate stone either.

## Verdict

**NOT PAYING as shipped.** The clean-vs-stony cash difference exists only on a
path the default run does not take, and the two offered mitigations are either
unreachable (trap) or more expensive than the damage they avoid (picking).

## Fix

- Repair the zoned path (F1) so the harvest cost is real on the opening farm.
- Make the trap purchasable/engageable (F2).
- Price stone picking as a contractor service or a cheaper implement, or raise
  the per-class value of picking, so the mitigation can pay back inside 365
  days.
- Replace the herd proxy in lens 22 with a stone/rock lens (or add one) so the
  committed evidence actually covers this prompt.
