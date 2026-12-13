# Stage 8 - Evidence and settlement

Prompt stage 8: does the fixed-seed probe show domain growth, a fixed system
set and a clean re-baseline at settlement, or is the pivot cosmetic?

## Is the pivot cosmetic?

**No.** Each pivot tool returns `OK` with created ids and writes real state plus
ledger entries (stage 3): herd and starter reserves, apiary colony with
`apiary`/`cash` posting, machine appended to the fleet with an `equipment`/`cash`
posting, parcel and field added with a `land`/`cash` (and optional term-loan)
posting. Net asset value therefore moves by the real purchase cost and the real
asset value, not by a notice. The plan baseline is a persisted record, and the
amendment chain is a real append with `revision`/`supersedes`.

## Probe design (not run in this batch)

Runtime probes are forbidden by the batch rules, so this is the exact probe to
run later:

Setup: `--seed 1`, standard realism ruleset, standard diversified opening farm,
365-day horizon.

Calls in order:

1. `get_observation` - record `domains`, `capabilities`, `systems`,
   `farmPlan`.
2. `record_farm_plan` with revenue/expense/capital and enterprise acreage.
3. `buy_livestock` (for example 6 dairy_cow).
4. `manage_bees` `{ action: 'establish' }`.
5. `buy_machine` for one catalog machine.
6. `buy_land` for one catalog parcel.
7. `record_farm_plan` with `amend: true` and revised acreage.
8. `get_observation`, `get_farm_plan_status`, `get_management_zones`,
   `get_action_capacity`.
9. One `end_phase` before and after the pivot.

Expected assertions, derived from source:

| Assertion | Expected today | Basis |
|---|---|---|
| `domains` grows | only `apiary` and `bees` added | `active-domains.ts:11-37`, opening state `scenario.ts:228-242`, `590`, `785` |
| `capabilities` apiary enables | true | `active-domains.ts:49-108` |
| `capabilities` has `bees` | absent | same |
| `domains` has `land` | absent | same |
| observation `systems` | changes (`apiary` appears) | `observe.ts:3120-3132`, `3670` |
| session expected systems | unchanged | `dispatcher.ts:445-446`, `tick.ts:94-96` |
| `end_phase` does not throw | throws nothing | `assertSameSystemSet` |
| plan current revision | 1, `supersedes` first plan | `farm-plan.ts:138-144`, `204-224` |
| plans retained | 2 | `farm-plan.ts:146-156` |
| new field count | +1 | `leases.ts:986-1012` |
| new field `zones`/`gridRef` | absent | `leases.ts:986-1012` |

## Settlement

The pivot's costs settle immediately and correctly through the ledger; the
benefit (new livestock, hives, machine capacity, land) settles over the season.
Whether the pivot increases end-of-year NAV was not assessed - that needs the
365-day run above, not a source read.

## Verdict

The pivot is live and settles, the system set is invariant in the engine, and
the re-baseline path resolves correctly. What the probe would not show is a
multi-enterprise domain projection: three of the four pivot legs are invisible
to `activeDomains`, and the one agent-visible system list moves when the real
set does not. Fix MP-01 and MP-02 before quoting the domain projection as
evidence of a successful pivot.
