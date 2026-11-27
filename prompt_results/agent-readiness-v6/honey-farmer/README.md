# Honey farmer (apiary only) — audit index

**Persona:** AI agent running bees and apiary products only: establish colonies, place/split hives, feed/water/treat/requeen, manage Varroa and winter losses, accept pollination contracts, extract and grade honey, manage storage/carryover/oversupply, and sell honey through buyer channels. No crop-for-sale, cattle, poultry or greenhouse enterprise.
**Verdict:** Partially functional. The apiary loop is source-verified with one `manage_bees` registration, live pollination/oversupply helper callers, Evening lot-minting harvest, and shared withdrawal holds at every sale outlet. Economic viability for an apiary-only persona is not verified; no runtime probe was authorized.

## Evidence posture

- Source-verified by direct reads of non-test `lat.md/` docs, root `README.md`/`CHANGELOG.md`, and current `src/` files. No `bun test`, full check chain, live model provider or dispatcher probe was run (no explicit operator authorization). Runtime: **not re-probed**.
- Recorded persona parameters (no evidence derived from them): `--seed 1`, ruleset `standard`, default opening scenario, horizon 365 days.
- `lat.md/navigation.md` was unreadable (filesystem I/O error); see `verification.md`.

## Stage documents

1. [Orientation](stage-1-orientation.md) — quality, treatment guard, inspect, observation, profit levers.
2. [Establishment](stage-2-establishment.md) — establish/place/plan_move and helper boundaries.
3. [Colony management](stage-3-colony-management.md) — feed/water/treat/requeen/split/reposition/upkeep.
4. [Pollination](stage-4-pollination.md) — offers, contracts, hive counts, standing effects.
5. [Harvest](stage-5-harvest.md) — Evening lot mint vs advisory extraction/grade/storage/forage/standing.
6. [Sale and profit](stage-6-sale-and-profit.md) — channels, holds, caller-price rejection, 365-day reconciliation.

## Cross-cutting

- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)

## Overall verdict detail

| Dimension | Result |
|---|---|
| Technical support | Partially functional — one registration, distinct contract/harvest/upkeep mutations, shared sale gate; advisory-only helpers remain. |
| Economic viability | Not proven for an apiary-only persona; no seed-specific margin published. |

## Top findings

| ID | Severity | Finding |
|---|---|---|
| HNY-01 | High | Apiary-only economics unverified; no fixed-seed persona margin. |
| HNY-02 | Medium | `extraction`/`extraction_plan` with `quantityKg` books labor and reduces colony honey but mints no inventory lot — easily mistaken for `harvest`. |
| HNY-03 | Medium | `grade`/`honey_grade` and `standing`/`buyer_standing` are state-derived reads with no dedicated public aliases; caller overrides are ignored but not always echoed. |
