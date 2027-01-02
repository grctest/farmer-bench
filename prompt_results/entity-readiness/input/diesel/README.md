# Diesel (input product entity) — individual-entity audit

Source-first audit for `prompts/plan-prompt/input-12-diesel.md`, re-derived from the current tree on 2026-12-29, then implemented and re-verified on 2027-01-01.

## Verdict (post-implementation, 2027-01-01)

**Implemented and verified.** Every finding raised by the 2026-12-29 audit is now fixed in the tree and covered by regression tests; nothing is left partial or deferred.

- D-02, D-03, D-04, D-06, D-07, D-08, D-09 — implemented and verified by `tests/unit/entity-readiness/input-diesel.test.ts` plus the existing fuel suites.
- D-05 — the duplicate `order_input` diesel path now enforces the 2,000 L yard cap, the 15 c/L yard delivery fee and the `summer` grade stamp (fixed in-tree before this pass) and is asserted by the diesel regression test.
- D-01 — not reproducible; a `drainFirst` grade-swap path exists and preserves litres by disposal at the quoted price.

See "Implementation status" in [findings-and-fixes.md](findings-and-fixes.md) for files, symbols and evidence per finding. Runtime success beyond the targeted tests is not claimed.

## Verdict (original audit, 2026-12-29)

**Partially functional (source-verified; runtime not re-probed).**

## Audit profile

| Field | Value |
| --- | --- |
| Seed | `3` (fixed; recorded for any future probe, no dispatcher probe executed) |
| Ruleset | `realism_v1` (the only ruleset) |
| Opening scenario | `standard` canonical opening |
| Horizon | 365 days / 1,460 ticks |
| Opening fuel state | `OPENING_DIESEL_LOT`: `L-001`, 1,000 L, `summer`, clean, `fuel_tank`, value 120,000 cents |
| Evidence classes | `source-verified` on today's code; `historical` for the prior caveat list; **no `runtime-probed` claims** |

No fixed-seed public-dispatcher probe was run (operator authorization was not supplied), so runtime success is not claimed. A read-only catalog load of `loadCatalogBundle()` was exercised to confirm the `diesel` row; that is not a dispatcher/session probe.

## Verdict

**Partially functional (source-verified; runtime not re-probed).**

- **Technical support: partial.** The main diesel loop is exposed, reachable, wired through engine helpers, observable and ledger-backed. The published tiers, catalog base quote, one-shot delivery and active-only shock filtering are present. Three High findings break the stated gate contract: a fractional refuel shortfall throws a harness error (D-02), tankless burn is priced at the delivered price including the delivery fee and bulk tier (D-04), and a second diesel order path (`order_input`) bypasses the 2,000 L yard cap and mints ungraded diesel lots that `refuel` refuses (D-05). Medium findings cover silent overfill truncation (D-03), catalog/code duplication of delivery fees and bulk tiers (D-07), and an observation quote that omits the catalog diesel row (D-08). D-01 (full-tank winter swap destroying litres) is **not reproducible** in current source.
- **Economic result: not re-probed.** Source arithmetic on the catalog base (120 c/L): a 500 L yard delivery costs 66,150 c (132.30 c/L), a 1,000 L delivery costs 128,250 c (128.25 c/L), the elevator pump is 140 c/L, and the opening 1,000 L lot is 120,000 c. D-04 overstates a tankless 7 L/h tractor hour by 15 c/L (945 c instead of 840 c), and D-05 permits up to `INPUT_STOCK_CAPS.fuel = 50,000` L of ungraded diesel outside the 2,000 L tank, so the entity's economics are not proven end-to-end.

## Stage results

| # | Stage | Verdict | Key evidence |
| --- | --- | --- | --- |
| 1 | Catalog identity | Partially functional | `fuel.json` diesel row loads; `dieselQuoteCentsPerL` uses catalog base; caller price not in schemas. Fees/tiers duplicated in code (D-07); observation omits catalog (D-08); `order_input` bypasses the yard path (D-05). |
| 2 | Delivery pricing | Partially functional | `fuelBulkDiscountRate`/`fuelDeliveryCostCents` apply to delivered volume with a 120 c/L floor; fractional shortfall throws (D-02); burn also uses delivered price (D-04); catalog fee/tier not read (D-07). |
| 3 | Tank bound | Partially functional | `refuelTank` clamps at capacity, `fuelBurnAgainstReserve` holds the 5 L floor; overfill is silently truncated (D-03); `order_input` ignores the 2,000 L cap (D-05). |
| 4 | Burn authority | Partially functional | Scheduler/machinery burn is derived from persisted machine rate and work hours, debited from `fuelTankL`; tankless/TMR burn is overpriced (D-04). |
| 5 | Shock behaviour | Functional (source-verified) | Active shock filter and expiry sweep work on the end date; quote/rationing read active records; `supplyShockRationingPct` itself has no clock (D-09, Low). |

## Findings

| ID | Severity | Status | Summary |
| --- | --- | --- | --- |
| D-02 | High | open | Fractional refuel shortfall passes a non-integer to `fuelDeliveryCostCents` → `RangeError` → `HARNESS_ERROR` |
| D-04 | High | open | Tankless-machine and TMR burn is charged at the delivered price (delivery fee + bulk tier on per-operation litres) |
| D-05 | High | open | `order_input` accepts diesel, bypasses the 2,000 L yard cap, and delivers an ungraded lot `refuel` rejects |
| D-03 | Medium | open | Machine overfill is silently truncated with `OK` instead of a `TANK_OVERFILL` rejection; `TANK_OVERFILL` is unregistered |
| D-07 | Medium | open | Catalog `quote_adjustments` and `fuel_terminal` bulk tiers are duplicated as code constants and not read by the refuel path |
| D-08 | Medium | open | `get_observation` `fuel.quoteCentsPerL` calls the quoter without the catalog diesel product and can diverge from settlement |
| D-06 | Low | open | Fuel spend is split across `fuel` and `fuel_expense` and collapsed into one cost, weakening attribution |
| D-09 | Low | open | `supplyShockRationingPct` ignores the clock and relies on caller-side active filtering |
| D-01 | — | not reproducible | No full-tank winter swap path exists; a full tank returns `TANK_FULL` |

## Files

- [stage-1-catalog-identity.md](stage-1-catalog-identity.md)
- [stage-2-delivery-pricing.md](stage-2-delivery-pricing.md)
- [stage-3-tank-bound.md](stage-3-tank-bound.md)
- [stage-4-burn-authority.md](stage-4-burn-authority.md)
- [stage-5-shock-behaviour.md](stage-5-shock-behaviour.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Method

- Read the required `lat.md/` docs (non-test Markdown directly under `lat.md/`), `README.md` and `CHANGELOG.md`, then re-derived current behaviour from `TOOL_REGISTRY` through handlers, engine mutations, tick callers, observation, ledger and NAV.
- No source, test, catalog, config or `lat.md/` files were modified.
- Prior reports in this folder were replaced; no `prior/` or `probes/` directory was touched.
