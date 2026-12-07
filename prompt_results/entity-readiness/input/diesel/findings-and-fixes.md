# Findings and fixes — diesel

Fixed setup: seed 42, current ruleset, standard diversified farm, 365 days. Runtime not re-probed.

## DIE-01 — The `burn` fuel-lot outlet has no live caller
- **Severity: High**
- **Evidence class: source-verified**
- **Where:** `src/farmbench/engine/fuel-pricing.ts:138-145` (`FUEL_LOT_EXIT_OUTLETS` includes `burn`), `:166-189` (`fuelLotOutletGate`); callers only at `tools/registry/market-channels.ts:631` (sale), `engine/lender.ts:210` (collateral), `tools/registry/insurance.ts:89` (insurance); yard draw `tools/registry/machinery-logistics.ts:1321-1354` and machine refuel `:899-904,986-991` never call it.
- **Why it matters:** A diesel lot stamped `fuelQualityStamp: 'contaminated'` (or a summer-grade lot used in a winter cold start) is still burned by the refuel path. The contamination/grade gate that protects sale, collateral and insurance is bypassed at the one outlet where the fuel is actually consumed. This is a helper with no live caller for its primary outlet.
- **Exact fix:** In `consumeDiesel` and the machine-refuel branch, call `fuelLotOutletGate(lot, 'burn', input, { requireWinter: <cold machine> })` for each diesel lot before drawing it, and on refusal return the `FUEL_CONTAMINATED`/`FUEL_GRADE_MISMATCH` code plus the `refusedLotDisposal` enabling tool. Thread `requireWinter` from the machine's cold-start condition.
- **Positive regression:** Clean winter-grade diesel refuels normally and posts one expense.
- **Negative regression:** A contaminated diesel lot is refused with `FUEL_CONTAMINATED`, no litres enter the tank, and the lot is unchanged; summer diesel in a cold start is refused with `FUEL_GRADE_MISMATCH`.

## DIE-02 — `refuelTank` silently clamps overflow in the default overload
- **Severity: Low**
- **Evidence class: source-verified**
- **Where:** `src/farmbench/engine/machinery.ts:615-628`; callers `tools/registry/machinery-logistics.ts:899-904,986-991` (no `withResult`).
- **Why it matters:** Only the `withResult: true` overload reports `TANK_OVERFILL`. The tool path relies on a pre-clamped `fill`, so it is correct today, but any future caller passing an unbounded amount is silently truncated instead of receiving the specific rejection the stage rubric asks for.
- **Exact fix:** Make the tool callers pass `withResult: true` and surface `TANK_OVERFILL`, or remove the silent overload so callers must handle the result.
- **Positive regression:** A bounded top-up returns `ok: true`.
- **Negative regression:** An over-capacity request returns `TANK_OVERFILL` with the overflow litres and charges only for the accepted litres.

## DIE-03 — `fuelDeliveryCostCents` silently floors a caller price
- **Severity: Low**
- **Evidence class: source-verified**
- **Where:** `src/farmbench/engine/fuel-pricing.ts:52`.
- **Why it matters:** A sub-floor `dieselCentsPerL` is raised to `DIESEL_PRICE_CENTS_PER_L` without notice. This neutralizes any price-underflow exploit, but a caller reasoning about a shocked low quote is silently charged the base.
- **Exact fix:** Clamp in the caller (`dieselQuoteCentsPerL` already produces the authoritative value) and document/echo the floor, or return a `{ cents, floored }` result.
- **Positive regression:** A quote at or above the base is used unchanged.
- **Negative regression:** A sub-floor price is reported as floored rather than silently replaced.

## DIE-04 — Economics not attributable
- **Severity: Medium**
- **Evidence class: source-verified**
- **Where:** `catalog/data/products/fuel.json:16-20` (low confidence); no fixed-seed run.
- **Why it matters:** Per-litre fuel cost is a provisional anchor; the delivered cost, bulk tier and shock multiplier cannot be shown economically meaningful without a run.
- **Exact fix:** Calibrate the diesel price against a cited source and run a fixed-seed 365-day machinery season.
- **Positive regression:** A calibrated season shows the bulk tier reduces delivered cost per litre.
- **Negative regression:** A supply-shock seed raises the delivered cost and the run still completes without a harness fault.
