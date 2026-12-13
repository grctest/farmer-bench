# Stage 4 - Night posting

**Question:** does `patronageNight` actually post the distribution on the finance night path?

**Answer:** it is wired into the Night finance system and does post when eligible bushels exist - but no reachable state has any.

## What works (source-verified)

- `patronageNight` is called from the Night finance system (`src/farmbench/engine/finance-system.ts:181`) with the Night context.
- On day 365 of a crop year, for a co-op member, it splits `coopPatronageCents(eligibleBushels)` with `PATRONAGE_CASH_PCT`, updates `coop.equityCents`, `cashPatronageCents`, `patronizedBushels` and `lastPatronageYearIndex`, emits a `COOP_PATRONAGE` notice, and posts once-keyed ledger entries for both legs (`src/farmbench/engine/finance/transfers-night.ts:62-178`).
- Replays are guarded by ledger once keys and `lastPatronageYearIndex` (`transfers-night.ts:76-82`; invariant at `src/farmbench/engine/state/invariants.ts:278-293`).

## What is broken or missing for an agent

### C37-01 - Eligible bushels are always zero in a reachable state

`eligibleBushels = (coop.deliveredBushels ?? 0) − (coop.patronizedBushels ?? 0)` (`transfers-night.ts:83-86`). The only writer of `deliveredBushels` is `deliver_to_coop`, which adds the same bushels to `patronizedBushels` at the same time (`src/farmbench/tools/registry/community.ts:814-817`) because it has already paid the split at delivery (`:742-783`). So the Night distribution never posts in a real run; the day-365 branch, its once keys and its notice are dead. Checked-in Night tests construct `deliveredBushels` directly (`tests/unit/engine/enh-night-exactly-once.test.ts:51-75`; `tests/unit/engine/p0-energy-ecosystem-integrity.test.ts:380-414`), which is why they can observe postings.

**Why it matters:** the finance-night documentation describes patronage as a Night settlement, but a real season settles at delivery. An agent waiting for the year-end distribution waits for nothing.

**Fix:** pick one settlement authority (see [stage-02-split.md](stage-02-split.md)); remove the other's code and docs, or stop marking bushels patronized at delivery if Night is meant to be the true-up. Add a regression that a real delivery + Night posts exactly one split.

## Evidence

- Source symbols: `patronageNight`, `deliver_to_coop`, `lastPatronageYearIndex`.
- Live-caller chain: Night tick -> `finance-system.ts:181` -> `patronageNight` (`transfers-night.ts:62`) -> split (`:87`) -> ledger (`:120-154`).
- No dispatcher probe was run.
