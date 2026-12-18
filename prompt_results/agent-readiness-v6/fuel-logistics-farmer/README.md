# The fuel-logistics farmer — agent-readiness v6 (re-audit)

**Overall verdict: Partially functional.**

- **Technical support: Partially functional.** The public fuel loop is wired end to end — `refuel` is a single registered M/A/E machinery tool, yard lots and machine tanks persist, `deliverDueFuel` converts prepaid orders into inventory lots on the next morning, `machineCapabilityVerdict` gates dispatch on `FUEL_EMPTY`, and work-order burn draws the tank against a 5 L reserve. Nine defects remain, including one ledger state-corruption defect, a supply-shock rationing bypass across all refuel paths, and a cash-authority inconsistency in exactly those paths.
- **Economic viability: Not verifiable.** This is a source-only audit. No fixed-seed dispatcher probe was run (operator instruction), so no claim about persona profitability, a 365-day terminal state, or repeatability is made. Source arithmetic shows the tiers are real (2% at 500 L, 5% at 1,000 L, 15 c/L delivery fee, 20 c/L pump premium), but that does not establish a profitable fuel arbitrage.

## Evidence labels and provenance

| Label | Meaning here |
|---|---|
| **source-verified** | Read directly from current `src/farmbench` in this checkout. All current findings use this label. |
| **committed-artifact** | A committed design doc / CHANGELOG statement used only as intent, not as proof of runtime behaviour. |
| **runtime-probed** | None. No dispatcher probe, no test command, no live model provider was run. |
| **historical** | A prior audit (`prompt_results/agent-extra-readiness/interaction/fuel-reserve-gating-farmer`) used only as a lead. |

- **Seed / ruleset / opening / horizon of evidence:** No runtime evidence was used, so no seed, ruleset, opening scenario, or horizon is attached to a claim of success. Static claims are about the current source at all seeds. The historical lead used a documented fixed seed `--seed 1`, a 365-day season, and the standard opening (1,000 L summer diesel lot `L-001`, machines full); that seed is **historical**, not re-probed.
- **Fixed-seed dispatcher probe:** Skipped by operator instruction. Runtime behaviour was **not re-probed**; this audit relies on static file/symbol evidence only. A source-only audit can establish a defect or an impossibility, never runtime success.
- Intent sources read: all non-test Markdown directly under `lat.md/` (with the focused sections called out in the prompt), root `README.md` and `CHANGELOG.md`. `plans/` and `deferred/` were not read. `lat.md/tests/**` and `lat.md/.cache/**` were excluded.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Tanks, lots, quote, reserve and queue counts are visible; pending fuel *details* are not. |
| 2 | Bulk tiers and purchase | [02-bulk-tiers-and-purchase.md](02-bulk-tiers-and-purchase.md) | One quote authority exists; purchase and refuel take different rationing paths. |
| 3 | Yard and machine reserves | [03-yard-and-machine-reserves.md](03-yard-and-machine-reserves.md) | Machine 5 L reserve is enforced; no yard reserve floor exists. |
| 4 | Delivery | [04-delivery.md](04-delivery.md) | Prepaid next-morning lots are real and once-only; cash mirror is written directly. |
| 5 | Burn accounting | [05-burn-accounting.md](05-burn-accounting.md) | Burn draws the reserve and weight uplift is live; cost uses requested litres and inventory is credited twice. |
| 6 | Shock cover | [06-shock-cover.md](06-shock-cover.md) | Price shocks reach refuel; rationing does not. |
| 7 | Profit and repeatability | [07-profit-and-repeatability.md](07-profit-and-repeatability.md) | Cycles are mechanically repeatable; persona profitability not verifiable without a run. |

## Findings

See [findings-and-fixes.md](findings-and-fixes.md). Counts: **Critical 1, High 3, Medium 3, Low 2** (9 total).

Top findings:

1. **FL-01 (Critical)** — `fuelConsumptionPosting` burns debit `fuel` and credit `inventory` after refuel already debited `fuel_expense` and credited `inventory` (pump refuel credits `cash` with no inventory debit). One litre is expensed twice and inventory is credited twice; ledger inventory diverges from physical lots.
2. **FL-02 (High)** — `refuel` / `orderYardFuel` / `scheduleFuelDelivery` apply `supplyShockPriceMultiplier` but never `rationedSupplyQuantity`, while `order_input` diesel does. A fuel shock can ration the catalog path and be bypassed at full volume through `refuel`.
3. **FL-03 (High)** — Those same paths write `finance.cashCents = state.finance.cashCents - costCents` directly after posting a ledger cash credit, instead of `accountBalanceCents(ledger, 'cash')` used everywhere else.

## Resolved since prior audit

- **Prompt-listed F1 (High) is resolved — source-verified and NOT re-reported.** `src/farmbench/engine/scheduler/index.ts#postWorkOrderCosts` now derives the price from `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL` and posts through `src/farmbench/engine/machinery.ts#fuelConsumptionPosting` / `deliveredFuelPriceCentsPerL`, so burn and purchase share one macro/shock/catalog quote authority. The dated audit's line numbers were leads only; resolution was checked against the current owner, not the old aggregate file.
- **Prompt-listed F2 and F3 remain open** at their current owners: rationing bypass (FL-02) and direct cash-mirror writes (FL-03).
- The older `fuel-reserve-gating` report's "same litres expensed twice" finding is a **separate** defect from the resolved price-authority item and is re-derived in current source as FL-01.

## Verification

See [verification.md](verification.md) for the caller graph, the gate-by-gate check, and the explicit statement of what was not re-probed.
