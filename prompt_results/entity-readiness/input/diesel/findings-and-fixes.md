# Findings and fixes — Diesel (renewed analysis, 2026-11-30 current-source trace)

Scope: only Diesel. Re-derived from current `src/` by direct symbol/caller reads; claims are `source-verified` unless marked `committed-artifact`. No live model provider, `bun test`, or full suite was run, and dispatcher success is **not runtime-probed**. 1 prior finding(s) resolved since the prior audit; 3 finding(s) remain open.

## Open findings

### F-01 — Low — Low — Helper accepts an unvalidated price argument (Low)

`fuelDeliveryCostCents(litres, dieselCentsPerL = 120)` (fuel-pricing.ts:31-43) validates only that the optional price is finite and `>= 0`; a caller of the pure helper could pass a below-floor price and obtain a sub-floor quote. All public tools avoid this by deriving the price from `dieselQuoteCentsPerL` (machinery-logistics.ts:519-527,683,910,1011), and the default 120+15¢/L less the 5% tier still exceeds 120¢/L. **Evidence: source-verified; latent, not reachable through the public dispatcher.**
- **Fix.** Clamp or reject `dieselCentsPerL < DIESEL_PRICE_CENTS_PER_L` inside `fuelDeliveryCostCents`, or drop the parameter and require the quote object.
- **Positive regression.** Default and shocked quotes stay at or above the published floor.
- **Negative regression.** A sub-floor price argument is rejected or clamped.

### F-02 — Low — Low — `refuelTank` clamps and omits the reserve (Low)

`refuelTank` (machinery.ts:495-501) returns `min(capacity, current + amount)` silently; it has no reserve parameter and does not reject an overfill. The prompt attributes capacity-failure and the 5 L reserve to this helper, but they actually live in the handler (`TANK_FULL`, `TANK_CAPACITY`, fill clamp at machinery-logistics.ts:567-585) and in `fuelBurnAgainstReserve` (:1221). The functional outcome (no litre minting, reserve respected) is correct. **Evidence: source-verified; naming/scope drift, not a functional defect.**
- **Fix.** Add an explicit `TANK_OVERFILL` result to `refuelTank` and document the reserve as a burn-path invariant, or rename the helper to `clampTankLitres`.
- **Positive regression.** Overfill returns a distinct code and tank remains at capacity.
- **Negative regression.** No caller relies on silent clamping to hide an overfill request.

### F-03 — Low — Low — Economics not attributable (Low)

No source-only counterfactual isolates diesel cost per operation for seed 1001; no fixed-seed dispatcher run was probed. **Evidence: source-verified.**
- **Fix.** Add a fixed-seed counterfactual probe with explicit diesel-attributable operating margin.
- **Positive regression.** Probe reports diesel-attributable margin.
- **Negative regression.** No generic reference profitability presented as entity profitability.

## Resolved since the prior audit

| Prior ID / item | Prior claim | Current resolution (exact symbol) | Evidence |
|---|---|---|---|
| Price / burn authorities | previously reported | `dieselQuoteCentsPerL` derives price from catalog + shocks + market; volume-only tiers; one-time delivery posting with unique lot; `COLD_WEAR_MULTIPLIER`/`COLD_START_UPSET_PCT` (`machinery.ts`) | source-verified |

## Finding inventory

| ID | Severity | Status |
|---|---|---|
| F-01 | Low | OPEN — Low — Helper accepts an unvalidated price argument (Low) |
| F-02 | Low | OPEN — Low — `refuelTank` clamps and omits the reserve (Low) |
| F-03 | Low | OPEN — Low — Economics not attributable (Low) |

Verdict: **Partially functional**. Technical support is source-verified; economic viability is not runtime-established because no fixed-seed dispatcher run was authorized.

