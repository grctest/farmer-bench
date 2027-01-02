# Flower seed and plug SKUs — FarmBench individual-entity audit

Audit of `transplant`-free input entity `flower_seed_and_plugs`: the flower seed and plug
SKUs, their populations, ordering/deposit/delivery, inventory and planting identity, seed
expense, saved seed, observation, and profit/repeatability. Re-derived from current source
on 2026-12-29. Evidence class for every finding is **source-verified** unless marked
**committed-artifact**; no runtime probe was run.

## Verdict (post-implementation, 2027-01-01)

**Functional — all flagged defects fixed and verified by regression tests.**

- **Technical support: complete.** Plug and seed SKUs both satisfy the planting
  seed gate and population band on the default zoned path; cross-crop
  `seedLotId` aliasing is refused; the seed identity set, saved-seed/trait
  licence gate, observation slice, engine flower varieties, invariants,
  `order_input` idempotency and bulk seed-cost indicator are implemented.
- **Economic result: still not runtime-probed.** FLW-17 (flower catalog
  provenance `estimate`/`low`) is **Blocked** on external calibration sources
  and a 365-day fixed-seed run; profitability must not be inferred from catalog
  arithmetic. Every code-level finding in [findings-and-fixes.md](findings-and-fixes.md)
  now has an implementation entry and a regression test in
  `tests/unit/entity-readiness/flower-seed-and-plugs.test.ts`.

### Original audit verdict (2026-12-29, superseded)

**Partially functional.**

- **Technical support: partial.** The `seed-cut_flowers` / `seed-sunflower_flowers` half of
  the loop (catalog SKU → order → deposit → lead-time delivery → inventory lot → plant-order
  seed gate → single seed expense → flower stand → bunch settlement) resolves in source for
  the whole-field planting path. The plug half is **not plantable**, the flower population
  band does not reach the persisted stand on the default (zoned) planting path, a cross-crop
  `seedLotId` can bypass identity on the zoned path, and flower hybrids have no saved-seed
  guard.
- **Economic result: not runtime-probed.** Source arithmetic is recorded in
  [stage-10-profit-repeatability.md](stage-10-profit-repeatability.md); it is a catalog
  consistency check, not evidence that a fixed-seed 365-day run is profitable.

## Fixed audit context

- Seed: `flower-plugs-audit-2026` (proposed for any future probe)
- Ruleset: `standard` (all domains disabled except the minimum for planting)
- Opening scenario: canonical opening (`createOpening`), which attaches two zones to every
  opening field (`src/farmbench/engine/scenario.ts`, "opening now attaches explicit zones
  unconditionally")
- Horizon: 365-day crop year (two seasons for repeatability)

## Evidence summary

| Gate | Seed SKUs (`seed-*`) | Plug SKUs (`plug-*`) |
|---|---|---|
| Exposed in catalog/tools | yes — whole-field | yes — whole-field |
| Reachable to ordering | yes | yes — purchasable |
| Reachable to planting | yes | **no** (FLW-01) |
| Persisted population band | whole-field only | not applicable; no seeds/cell mapping (FLW-02, FLW-07) |
| Planting identity | whole-field yes; zoned explicit `seedLotId` bypass (FLW-05) | excluded from seed identity (FLW-04) |
| Single seed expense | yes | n/a (cannot plant) |
| Saved seed / relicensing | no hybrid guard (FLW-03) | no hybrid guard (FLW-03) |
| Observation of in-transit seed | `get_input_market` only, not `buildObservation` (FLW-06) | same |
| Invariants | work-order seed fields only; no seed-consumption invariant (FLW-09) | same |

## Findings

- **Critical: FLW-01** — plug SKUs are purchasable but cannot be planted
- **Critical: FLW-04** — plug SKUs are inconsistently outside the seed identity set
- **Critical: FLW-05** — explicit `seedLotId` bypasses crop identity on the zoned planting path
- **High: FLW-02** — flower population band never reaches the persisted stand on the default zoned path
- **High: FLW-03** — no cut-flower saved-seed/hybrid guard; `savedSeed` and `relicense_seed` apply to flower hybrids
- **Medium: FLW-06** — `buildObservation` does not disclose in-transit seed orders or seed-shortage alerts
- **Medium: FLW-07** — plug SKUs publish no seeds/cells-per-unit / tray mapping to the seeds/ac population band
- **Medium: FLW-09** — `assertStateInvariants` does not reconcile seed consumption or persisted flower population

Full detail, exact file/symbol fixes and regression scenarios:
[findings-and-fixes.md](findings-and-fixes.md).

## Report contents

- [verification.md](verification.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [stage-01-identity-catalog-discovery.md](stage-01-identity-catalog-discovery.md)
- [stage-02-populations-rates.md](stage-02-populations-rates.md)
- [stage-03-ordering-quote-deposit.md](stage-03-ordering-quote-deposit.md)
- [stage-04-inventory-delivery-lots.md](stage-04-inventory-delivery-lots.md)
- [stage-05-planting-identity.md](stage-05-planting-identity.md)
- [stage-06-seed-expense-budget.md](stage-06-seed-expense-budget.md)
- [stage-07-saved-seed-relicense.md](stage-07-saved-seed-relicense.md)
- [stage-08-observation-enabling-tool.md](stage-08-observation-enabling-tool.md)
- [stage-09-failure-modes.md](stage-09-failure-modes.md)
- [stage-10-profit-repeatability.md](stage-10-profit-repeatability.md)

## Method

- Started at `TOOL_REGISTRY`, followed `availableToolsForState`, `exportToolSchemas`,
  `invokeTool`, handler → engine mutation → scheduler/Night → observation → ledger/scoring →
  invariants.
- Every cited file/symbol was read in the current tree; `lat.md/` and `README.md` /
  `CHANGELOG.md` were read first for intent.
- No `bun test`, full check chain, live provider, or fixed-seed dispatcher probe was run.
- Label for every claim: **source-verified** (current code), **committed-artifact** (tests /
  docs), **historical** (prior reports, not used for current status).
