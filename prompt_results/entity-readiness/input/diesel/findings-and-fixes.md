# Findings and fixes — `diesel`

Severity: **Critical** core-loop/money-mint/harness crash; **High** advertised capability dead or materially misleading; **Medium** partial mechanic/hidden state/agent friction; **Low** localized drift. Every finding was re-checked against current source on this re-run.

## F-01 — Helper accepts an unvalidated price argument (Low)

`fuelDeliveryCostCents(litres, dieselCentsPerL = 120)` (fuel-pricing.ts:31-43) validates only that the optional price is finite and `>= 0`; a caller of the pure helper could pass a below-floor price and obtain a sub-floor quote. All public tools avoid this by deriving the price from `dieselQuoteCentsPerL` (machinery-logistics.ts:519-527,683,910,1011), and the default 120+15¢/L less the 5% tier still exceeds 120¢/L. **Evidence: source-verified; latent, not reachable through the public dispatcher.**
- **Fix.** Clamp or reject `dieselCentsPerL < DIESEL_PRICE_CENTS_PER_L` inside `fuelDeliveryCostCents`, or drop the parameter and require the quote object.
- **Positive regression.** Default and shocked quotes stay at or above the published floor.
- **Negative regression.** A sub-floor price argument is rejected or clamped.

## F-02 — `refuelTank` clamps and omits the reserve (Low)

`refuelTank` (machinery.ts:495-501) returns `min(capacity, current + amount)` silently; it has no reserve parameter and does not reject an overfill. The prompt attributes capacity-failure and the 5 L reserve to this helper, but they actually live in the handler (`TANK_FULL`, `TANK_CAPACITY`, fill clamp at machinery-logistics.ts:567-585) and in `fuelBurnAgainstReserve` (:1221). The functional outcome (no litre minting, reserve respected) is correct. **Evidence: source-verified; naming/scope drift, not a functional defect.**
- **Fix.** Add an explicit `TANK_OVERFILL` result to `refuelTank` and document the reserve as a burn-path invariant, or rename the helper to `clampTankLitres`.
- **Positive regression.** Overfill returns a distinct code and tank remains at capacity.
- **Negative regression.** No caller relies on silent clamping to hide an overfill request.

## F-03 — Economics not attributable (Low)

No source-only counterfactual isolates diesel cost per operation for seed 1001; no fixed-seed dispatcher run was probed. **Evidence: source-verified.**
- **Fix.** Add a fixed-seed counterfactual probe with explicit diesel-attributable operating margin.
- **Positive regression.** Probe reports diesel-attributable margin.
- **Negative regression.** No generic reference profitability presented as entity profitability.

## Resolved / now-fixed (verified this re-run)

- **Catalog price authority: confirmed.** No caller price enters any refuel/delivery tool; `dieselQuoteCentsPerL` reads catalog + active shocks + market.
- **Bulk tiers and delivery fee: confirmed** volume-only, with effective price above the published floor.
- **One-time delivery posting and unique lot: confirmed** (`scheduleFuelDelivery` posts prepaid once; `deliverDueFuel` dedupes by `inventoryLotId`).
- **Burn authority and 5 L reserve: confirmed live** via `fuelBurnAgainstReserve` with catalog per-hour rate.
- **Shock expiry: confirmed** active-only pricing and rationing; no stale tier after expiry.

## Non-findings (source-verified PASS)

Single catalog row, closed schemas, phase gating, non-destructive rejections, capacity guards, observable reserve alerts, settlement/NAV and invariant coverage. No money-mint or harness-crash path found in the audited seam.
