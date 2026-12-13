# Stage 7: Profit and repeatability

| Gate | Result | Evidence | Symbol |
| --- | --- | --- | --- |
| Settled | Pass (source) | source-verified | chore costs post once per call to `labor`/`cash`; egg lots carry `origin` and `storageQuality`; health and litter persist on the herd |
| Durable | Partial | source-verified | absolute-day ordinals (`yearIndex * 365 + day`) survive the year boundary; brooder expiry and litter decay use the same ordinal. `inventoryPesticide`-style day clamps do not apply here |
| Repeatable | Partial | source-verified | a second cycle works, but interval bypass (SC-03) and monotone litter decline (SC-02) mean the "repeat every interval" loop is not neutral |
| Economical | **Not established** | - | no fixed-seed 365-day dispatcher run was authorized; source cannot prove persona profitability |

## Cash and NAV path

- Chore cost: `labor` debit / `cash` credit via `postLedgerEntry`.
- Egg value: inventory `eggs` lot at `EGG_CENTS_PER_DOZEN`, sold through the
  common product outlet; NAV counts inventory.
- Herd value: `healthPct` feeds welfare and mortality; no direct NAV write
  from a chore.
- Guardian liability: `advanceHerdIncidentsNight` can post one
  `postGuardianDogLiability` charge for a freshly handled dog with a live
  incident - a real liability consumer of the walk stamp, posted once per
  day-stamped notice.

## Duplicate and guard behaviour

- Same chore, same day, same phase -> `PRECONDITION_FAILED` (no double pay).
- Same chore, same day, different phase -> accepted and paid again (SC-03).
- `collect_eggs` twice a day -> `PRECONDITION_FAILED`.
- `walk_guardian_dogs` on an empty herd -> `PRECONDITION_FAILED` ("no live guard to walk").
- A failed chore (wrong species, insufficient funds, withdrawal block) returns
  the original state - no partial ledger write.

## Economic caveat

Chore income is eggs only (plus health/welfare side effects). Costs are
900-1800c per chore plus 400c/day for yard water. A source-only audit can
compute the cost side but cannot establish that a seed-42 season recovers it;
report economic viability as unproven.
