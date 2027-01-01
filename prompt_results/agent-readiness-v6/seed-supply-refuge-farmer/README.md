# Prompt: The seed-supply and refuge farmer

Audit report for `prompts/scenario-prompts/64-seed-supply-refuge-farmer.md`, originally re-derived from the tree on 2026-12-29 and remediated on 2026-12-31. The original audit pass was source-first and source-only; the remediation added targeted regression tests (see `verification.md`). The final state is summarised under "Current verdict"; the original audit is preserved under "Pre-remediation snapshot".

## Current verdict (post-remediation, 2026-12-31)

**Fully functional — technical support (source- and targeted-test-verified). Economic result: not established (no fixed-seed 365-day run).**

- **Technical support: fully functional.** All 15 findings (SSR-01..SSR-15) are implemented and verified at source level with targeted regression tests. The seed-supply persona can now hit seed supply shocks, supplier strikes and price shocks, and reroute to a second seed supplier; the signed refuge obligation gates ordering, planting (whole-field and zoned) and settlement; stewardship licensing and fines are engine-derived with no caller bypass; supplier stock is cumulative; shock draws are per attempt; fractional lb/bu seed units round up; seed prices carry a live price index and a variety premium applied to order value; relicensing is idempotent; refuge records are never synthesised across records; substitutes are named and catalog-priced; and saved-seed quality is engine-derived.
- **Economic result: not established.** No fixed-seed 365-day run was executed in this pass (only targeted unit tests), so no profitability claim is made.

## Pre-remediation snapshot (audit, 2026-12-29)

### Verdict

**Partially functional**

- **Technical support: partial (source-verified).** The seed procurement spine is exposed and wired end to end: `get_input_market`, `order_input`, `cancel_input_order`, `relicense_seed`, prepaid ledger postings, morning delivery, one-time seed consumption at plant work-order binding, and the shortage alert. But the persona's distinguishing supply mechanics are not reachable for seed SKUs, the refuge gate can never activate, and trait-stewardship checks can be bypassed by caller-supplied fields or by omitting `seedLotId`. No runtime claim is made.
- **Economic result: not established.** No seed, ruleset, opening scenario, or 365-day horizon was probed. Source-derived arithmetic only: seed prices are time-invariant (no `price_index`, no seed supply shock), neutral supplier standing caps each order at ~90% fill, large seed orders always hit the 10% bulk tier, and cancelling a seed order forfeits 10% of the prepaid total.

## Evidence and method

- Evidence classes used: `source-verified` (current source symbols) only. `committed-artifact`, `runtime-probed` and `historical` claims are absent because no artifact or run was relied on.
- No runtime configuration was recorded. The nominal persona target would be `--seed 1`, `standard` ruleset, default opening scenario, 365-day horizon; **this was not run, so no claim depends on it.**
- Current implementation notes re-checked against source: M-64-1 (shock system creation) is resolved by `catalogSystemOptions` setting `shocksEnabled = true` unconditionally; SS-01 (seed consumed once at work-order binding) holds; SS-04's helper `supplierOrderFill` is now dead code and the actual fill is inline in `placeInputOrder`. M-64-2 and M-64-3 remain open and are reported below.
- Scope guardrails observed: no home-life, succession, variety agronomy, fertility, fuel-purchasing, or marketing audit beyond the seed-procurement touchpoints.

## Report contents

- [verification.md](verification.md) — symbol/argument resolution, re-check of prior claims, re-audit guard results
- [01-orientation.md](01-orientation.md) — input-market reads, inventory reads, ETAs, stock, standing, shortages
- [02-ordering.md](02-ordering.md) — `order_input`, `cancel_input_order`, deposits, fills, refunds, aliases
- [03-refuge.md](03-refuge.md) — order-time and planting-side refuge gate
- [04-shocks.md](04-shocks.md) — supply shocks, supplier strikes, rationing, alternate suppliers
- [05-caps.md](05-caps.md) — category caps, integer quantities, on-hand plus incoming
- [06-stewardship.md](06-stewardship.md) — saved seed, trait licence, germination, relicense, fines
- [07-profit.md](07-profit.md) — early/late/short/cancelled/compliant economics through settlement
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with fixes and regression scenarios

### Findings summary (pre-remediation)

| Rank | Id | Summary |
|---|---|---|
| High | SSR-01 | Seed SKU has no live shock/strike/rationing/alternate-supplier path |
| High | SSR-02 | Refuge requirement can never activate; planting-side refuge gate unreachable (M-64-2/M-64-3) |
| High | SSR-03 | Caller-forged `traitLicensed` and auto-selected unlicensed lots bypass stewardship |
| Medium | SSR-04 | Neutral supplier standing caps every order at 90% fill |
| Medium | SSR-05 | Refuge chamber/denominator mismatch and unconditional refuge gate on sampled lots |
| Medium | SSR-06 | Stock cap is per order; `available` ignores on-hand/in-transit; `onHand` misses variety lots |
| Medium | SSR-07 | `observe.ts` `pendingInputs` filters a nonexistent `input_order` kind and always reads 0 |
| Medium | SSR-08 | Strike/price-shock draws keyed per supplier-day, not per order |
| Medium | SSR-09 | Whole-number `seedUnits` refuses fractional lb/bu plantings |
| Low | SSR-10 | `supplierOrderFill` has zero callers; real fill is duplicated inline |
| Low | SSR-11 | Seed pricing is time-invariant; variety premium lost at 1-cent seed price |
| Low | SSR-12 | `relicense_seed` fine has no precondition that the lot is actually in breach |


## Findings status (post-remediation, 2026-12-31)

| Id | Rank | Status | Evidence |
|---|---|---|---|
| SSR-01 | High | Implemented and verified | `shock-seed-shortage` in supply-shock catalog; `coop_standard` + `seed_alt` carry strike/price-shock exposure; new tests in `tests/unit/agent-readiness-v6-seed-supply-refuge-farmer.test.ts` |
| SSR-02 | High | Implemented and verified | `refuge_record` programme obligation gates ordering and both planting paths (whole-field and zoned); tests cover REFUGE_REQUIRED, REFUGE_SHORTFALL and passing attestation |
| SSR-03 | High | Implemented and verified | Caller `traitLicensed` rejected; `requireSeedInventoryForPlantOrder` refuses every unlicensed matched lot and posts the 50,000c fine; relicense clears the gate |
| SSR-04 | Medium | Implemented and verified | `inputAvailabilityFactor(0.5) = 1`; neutral order fills the full request |
| SSR-05 | Medium | Implemented and verified | Refuge gate runs only for programmes with `refuge_record`; `deriveIdentityRecord` keeps one complete persisted pair (no `field.acres` denominator override) |
| SSR-06 | Medium | Implemented and verified | `productFamilyMatches` exposes `seed-<crop>::<variety>` on-hand/in-transit; consecutive orders deplete `stockByCategory` |
| SSR-07 | Medium | Implemented and verified | `logistics.pendingInputs` and top-level `pendingInputs` both count real `input_delivery` rows |
| SSR-08 | Medium | Implemented and verified | Persisted `orderSequence` attempt keys make a second same-day order draw fresh |
| SSR-09 | Medium | Implemented and verified | `wholeSeedUnitsForRate` rounds fractional lb/bu units up (82.5 -> 83); seed-count units still reject fractions |
| SSR-10 | Low | Implemented and verified | `supplierOrderFill` is the single fill helper on the order and quote paths |
| SSR-11 | Low | Implemented and verified | Seed products carry `price_index: "seed"` with a commodity beta; variety premium applied to order value (6% on 1-cent seed) |
| SSR-12 | Low | Implemented and verified | A second `relicense_seed` call returns `alreadyLicensed: true` with zero cash movement |
| SSR-13 | Low | Implemented and verified | `persistedRefugeAcres` selects one complete record by compliance ratio; sparse records return `REFUGE_REQUIRED` |
| SSR-14 | Low | Implemented and verified | Order result names `substituteSku` and its catalog unit price |
| SSR-15 | Low | Implemented and verified | Caller germination/vigor/purity rejected; saved-seed quality is engine-derived (75 / 0.8 / 0.95) |

See [findings-and-fixes.md](findings-and-fixes.md) for per-finding files, symbols, intentional behavior changes and exact verification commands.
