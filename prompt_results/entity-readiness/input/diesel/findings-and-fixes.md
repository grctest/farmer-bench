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
- **Re-verified:** `fuelLotOutletGate` still has exactly three callers (`market-channels.ts:631`, `lender.ts:210`, `insurance.ts:89`); `consumeDiesel` (`machinery-logistics.ts:1321-1354`) filters only on `productId === 'diesel'` and never reads `fuelQualityStamp`/`fuelGrade`; machine refuel uses `refuelTank` directly at `:899` and `:986` (source-verified).

## DIE-02 — `refuelTank` silently clamps overflow in the default overload
- **Severity: Low**
- **Evidence class: source-verified**
- **Where:** `src/farmbench/engine/machinery.ts:615-628`; callers `tools/registry/machinery-logistics.ts:899-904,986-991` (no `withResult`).
- **Why it matters:** Only the `withResult: true` overload reports `TANK_OVERFILL`. The tool path relies on a pre-clamped `fill`, so it is correct today, but any future caller passing an unbounded amount is silently truncated instead of receiving the specific rejection the stage rubric asks for.
- **Exact fix:** Make the tool callers pass `withResult: true` and surface `TANK_OVERFILL`, or remove the silent overload so callers must handle the result.
- **Positive regression:** A bounded top-up returns `ok: true`.
- **Negative regression:** An over-capacity request returns `TANK_OVERFILL` with the overflow litres and charges only for the accepted litres.
- **Re-verified:** `refuelTank` still returns a bare number unless `withResult === true` (`machinery.ts:621-627`); both tool call sites still omit the flag (`machinery-logistics.ts:899,986`) (source-verified).

## DIE-03 — `fuelDeliveryCostCents` silently floors a caller price
- **Severity: Low**
- **Evidence class: source-verified**
- **Where:** `src/farmbench/engine/fuel-pricing.ts:52`.
- **Why it matters:** A sub-floor `dieselCentsPerL` is raised to `DIESEL_PRICE_CENTS_PER_L` without notice. This neutralizes any price-underflow exploit, but a caller reasoning about a shocked low quote is silently charged the base.
- **Exact fix:** Clamp in the caller (`dieselQuoteCentsPerL` already produces the authoritative value) and document/echo the floor, or return a `{ cents, floored }` result.
- **Positive regression:** A quote at or above the base is used unchanged.
- **Negative regression:** A sub-floor price is reported as floored rather than silently replaced.
- **Re-verified:** `const baseCentsPerL = Math.max(DIESEL_PRICE_CENTS_PER_L, dieselCentsPerL)` at `fuel-pricing.ts:52` (source-verified).

## DIE-04 — Economics not attributable
- **Severity: Medium**
- **Evidence class: source-verified (needs-runtime for the economic claim)**
- **Where:** `src/farmbench/catalog/data/products/fuel.json:16-20` (low confidence; the path is under `src/farmbench/`); no fixed-seed run.
- **Why it matters:** Per-litre fuel cost is a provisional anchor; the delivered cost, bulk tier and shock multiplier cannot be shown economically meaningful without a run.
- **Exact fix:** Calibrate the diesel price against a cited source and run a fixed-seed 365-day machinery season.
- **Positive regression:** A calibrated season shows the bulk tier reduces delivered cost per litre.
- **Negative regression:** A supply-shock seed raises the delivered cost and the run still completes without a harness fault.
- **Re-verified:** the catalog row still carries `provenance.confidence: low` and a note that the winter-blend premium is unspecified (`fuel.json:16-20`); no committed fixed-seed fuel artifact was found (source-verified / needs-runtime).

## New findings (enhancement pass)

## NEW-01 (High) — `refuel` trusts the caller's `grade` label and stamps `winterDiesel` without checking the drawn lot's grade

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/registry/machinery-logistics.ts:785-792` (caller `grade`), `:905`, `:934`, `:992-994` (`winterDiesel: grade === 'winter'`), `:1321-1354` (`consumeDiesel` ignores `fuelGrade`); delivered lots carry no grade (`engine/machinery-system.ts:1130-1141`).
- **Why it matters:** `winterDiesel` is the sole input to `coldStartFailureRisk` (`machinery.ts:1494-1500`), so any caller can request `grade: 'winter'` against a summer or ungraded yard lot and eliminate the 0.25 cold-start upset for free. Yard deliveries never stamp `fuelGrade`, so no winter lot can exist in inventory; the label is pure caller trust. This is the same trust boundary DIE-01 exposes at the burn outlet, but it remains even if the lot gate is wired, because the lot grade is never persisted or compared.
- **Exact fix:** Resolve the grade from the drawn lot(s) (`lot.fuelGrade`) and refuse `grade: 'winter'` when the yard stock is not winter grade (or charge the winter premium and stamp the delivered lot's grade in `scheduleFuelDelivery`). Set `winterDiesel` from the lot grade, not the argument.
- **Positive regression:** Drawing a stamped winter lot sets `winterDiesel: true` and cold-start risk 0.
- **Negative regression:** Requesting winter grade from a summer lot is refused with `FUEL_GRADE_MISMATCH`, leaves `winterDiesel` unchanged and posts no expense.

## Enhancement pass summary

| ID | Disposition | Current evidence |
|---|---|---|
| DIE-01 | Confirmed | `fuel-pricing.ts:138-189`; callers `market-channels.ts:631`, `lender.ts:210`, `insurance.ts:89`; `machinery-logistics.ts:1321-1354` |
| DIE-02 | Confirmed | `machinery.ts:615-628`; `machinery-logistics.ts:899,986` |
| DIE-03 | Confirmed | `fuel-pricing.ts:52` |
| DIE-04 | Confirmed (needs-runtime) | `fuel.json:16-20`; no fixed-seed run |
| NEW-01 | New (High) | `machinery-logistics.ts:785-792,905,934,992-994,1321-1354`; `machinery-system.ts:1130-1141`; `machinery.ts:1494-1500` |

Counts: 4 confirmed / 0 corrected / 0 invalidated / 1 new. All claims source-verified; runtime not re-probed (seed 42, current ruleset, "standard diversified farm", 365 days).

<!-- implementation-progress:start -->
## Implementation progress (updated)

Related fixes have been implemented in source since this report was written:

- `FIX-DIESEL-GRADE` - Refuel grade derived from drawn lot, not caller label. Source: `tools/registry/machinery-logistics.ts`. Test: `tests/unit/engine/enh-diesel-grade.test.ts`.

Re-verify scope before re-reporting. If the specific finding is closed, mark it closed;
if a residual gap remains, narrow the finding to that gap. Full register:
`prompt_results/_synthesis/06-implementation-register.md`.
<!-- implementation-progress:end -->
