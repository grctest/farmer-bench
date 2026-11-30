# Findings and fixes — fuel-logistics-farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/farmbench` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **historical** (prior-audit leads), **runtime-probed: none**. No live model provider, public-dispatcher probe, `bun test`, or full check suite was run; no source, test, plan, config or `lat.md/` file was modified.

**Frame:** seed 1 (recorded, not probed) · ruleset `standard` · canonical/base opening · 365-day horizon. Findings are severity-ranked; each carries an exact file/symbol fix plus a proposed positive and negative regression.

## Still open in current source

### F1

**Severity:** High · **Stage:** OPEN (partially mitigated, source-verified)

**Finding (source-verified; re-confirmed against current source).** Burn and purchase still use different price authorities for the on-board-tank regime: `postWorkOrderCosts` prices regime fuel at `DIESEL_PRICE_CENTS_PER_L * fuelMultiplier` (`engine/scheduler/index.ts:1724`) while purchase uses `dieselQuoteCentsPerL` (catalog base + shock + macro, `engine/machinery.ts:1152-1164`) and `fuelDeliveryCostCents`. A shared `deliveredFuelPriceCentsPerL` helper was added (`:1602-1607`) but only feeds the non-regime fallback (`:1732`), so a machine with `fuelTankL` still burns at a different cents/L than the litre it was bought for.

**Current symbol.** (embedded in finding)

**Fix (exact symbol).** Have `postWorkOrderCosts` call `dieselQuoteCentsPerL` (or one shared `effectiveDieselCentsPerL`) on the same catalog/shock/market inputs for both the regime and fallback branches; delete the local constant burn basis.

**Positive regression (proposed).** With a catalog diesel price and a 1000 L tier, work-order fuel debit per litre equals the purchase effective price.

**Negative regression (proposed).** Under a shock, purchase debits catalog×shock×macro while the regime burn debits 120×shock — current divergence.

### F2

**Severity:** Medium · **Stage:** OPEN (source-verified)

**Finding (source-verified; re-confirmed against current source).** `refuel` yard orders apply the shock price multiplier (`dieselQuoteCentsPerL`, `tools/registry/machinery-logistics.ts:519`) but never call `rationedSupplyQuantity`; live ration callers exist only in `engine/input-market.ts:673`, `engine/supply-shocks.ts:431` and `tools/registry/market-input-quote.ts:83`. A fuel shock can be bypassed by ordering diesel through `refuel`.

**Current symbol.** (embedded in finding)

**Fix (exact symbol).** In `machinery-logistics.ts#orderYardFuel`, apply `rationedSupplyQuantity` with the same shock inputs used by `placeInputOrder` and cap scheduled litres; return a specific ration code when capped.

**Positive regression (proposed).** During a rationed shock, `refuel` delivery quantity is capped like `order_input`.

**Negative regression (proposed).** Under rationing, `order_input` is capped but `refuel` orders the full requested litres.

### F3

**Severity:** Medium · **Stage:** OPEN (source-verified)

**Finding (source-verified; re-confirmed against current source).** `scheduleFuelDelivery` sets `finance.cashCents = state.finance.cashCents - costCents` (`tools/registry/machinery-logistics.ts:937-940`) although `postLedgerEntry` already credits cash (`:920-932`); other paths derive cash from `accountBalanceCents(ledger,'cash')` (`:1272`, `:1439`). Two cash authorities can drift after any ledger-only adjustment.

**Current symbol.** (embedded in finding)

**Fix (exact symbol).** Replace the manual subtraction with `accountBalanceCents(ledger,'cash')` in `scheduleFuelDelivery`.

**Positive regression (proposed).** Yard order cash equals the ledger cash balance after posting.

**Negative regression (proposed).** Inject a ledger-only cash adjustment; subsequent yard order recomputes from stale `finance.cashCents`.

### F4

**Severity:** Low · **Stage:** OPEN (source-verified)

**Finding (source-verified; re-confirmed against current source).** No enforceable yard reserve floor: `orderYardFuel` and the machine refuel branch check only the 2,000 L yard capacity and pending orders (`tools/registry/machinery-logistics.ts:990-997`, `:668-681`); the 5 L reserve is per-machine (`engine/machinery.ts:1115`). Any documentation of a yard reserve is unsupported.

**Current symbol.** (embedded in finding)

**Fix (exact symbol).** If a reserve is intended, add a `MIN_YARD_DIESEL_L` constant in `engine/fuel-pricing.ts` and a guard in `orderYardFuel`; otherwise document that only machine reserves exist.

**Positive regression (proposed).** A yard order that would drop stock below the published floor returns a specific code.

**Negative regression (proposed).** Drain the yard tank to zero with repeated refuels; no yard-reserve rejection occurs.

Severity tally (open): High 1, Medium 2, Low 1.

## Resolved since the prior audit

These previously-open findings no longer reproduce at current source. Each is closed by the exact current symbol named; they are carried for continuity only and are **not** open findings.

- None confirmed in this renewal.

## Current implementation context (post-remediation)

New/relevant symbols: `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER`, `src/farmbench/engine/machinery.ts#COLD_START_UPSET_PCT`.
Changed files: `src/farmbench/engine/machinery.ts`, `src/farmbench/engine/power-system.ts`, `src/farmbench/tools/registry/machinery-logistics.ts`, `src/farmbench/engine/finance-system.ts`.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds; persona profitability is not claimed without a fixed-seed persona run.

---

_Historical prior-audit text retained below for continuity; the renewed status above is authoritative._

# Findings and fixes — fuel-logistics farmer

Re-run against current source: 2026-11-29, HEAD `b170effb` (prior audit snapshot `b22a8a34`, 2026-11-28).

Evidence class policy:
- **source-verified** — traced directly in current `src/` on 2026-11-29; this is the basis of every material finding below.
- **committed-artifact** — the prior dated report (`b22a8a34` / 2026-11-28); a lead only, not proof that today's source behaves identically.
- **runtime-probed** — a fixed-seed public-dispatcher execution; none was authorized or run, so runtime behavior is **not re-probed**.
- **historical** — a prior-audit claim not re-established against current source.

Design context: 365-day horizon, four-phase day clock. Seed/ruleset/opening scenario/horizon are recorded where the design documents them, but **no fixed-seed run evidence is claimed**. `bun test`, the full check chain, and live model providers were not run. A source-only audit establishes a defect or an arithmetic impossibility; it cannot establish runtime success or one-seed persona profitability. Prior `agent-readiness*/`, `code-quality*/`, sales and environmental reports were consulted only after current findings were formed.

Ranking: **Critical** (core-loop blocker, state corruption, harness crash, money mint) · **High** (advertised capability dead, materially misleading, economically exploitable, major compliance gap) · **Medium** (partial mechanic, hidden state, material agent friction) · **Low** (localized schema/document/helper drift).

| ID | Severity | Status | Finding (current source) | Exact fix | Positive regression | Negative regression |
|---|---|---|---|---|---|---|
| F1 | High | OPEN (partially mitigated, source-verified) | Burn and purchase still use different price authorities for the on-board-tank regime: `postWorkOrderCosts` prices regime fuel at `DIESEL_PRICE_CENTS_PER_L * fuelMultiplier` (`engine/scheduler/index.ts:1724`) while purchase uses `dieselQuoteCentsPerL` (catalog base + shock + macro, `engine/machinery.ts:1152-1164`) and `fuelDeliveryCostCents`. A shared `deliveredFuelPriceCentsPerL` helper was added (`:1602-1607`) but only feeds the non-regime fallback (`:1732`), so a machine with `fuelTankL` still burns at a different cents/L than the litre it was bought for. | Have `postWorkOrderCosts` call `dieselQuoteCentsPerL` (or one shared `effectiveDieselCentsPerL`) on the same catalog/shock/market inputs for both the regime and fallback branches; delete the local constant burn basis. | With a catalog diesel price and a 1000 L tier, work-order fuel debit per litre equals the purchase effective price. | Under a shock, purchase debits catalog×shock×macro while the regime burn debits 120×shock — current divergence. |
| F2 | Medium | OPEN (source-verified) | `refuel` yard orders apply the shock price multiplier (`dieselQuoteCentsPerL`, `tools/registry/machinery-logistics.ts:519`) but never call `rationedSupplyQuantity`; live ration callers exist only in `engine/input-market.ts:673`, `engine/supply-shocks.ts:431` and `tools/registry/market-input-quote.ts:83`. A fuel shock can be bypassed by ordering diesel through `refuel`. | In `machinery-logistics.ts#orderYardFuel`, apply `rationedSupplyQuantity` with the same shock inputs used by `placeInputOrder` and cap scheduled litres; return a specific ration code when capped. | During a rationed shock, `refuel` delivery quantity is capped like `order_input`. | Under rationing, `order_input` is capped but `refuel` orders the full requested litres. |
| F3 | Medium | OPEN (source-verified) | `scheduleFuelDelivery` sets `finance.cashCents = state.finance.cashCents - costCents` (`tools/registry/machinery-logistics.ts:937-940`) although `postLedgerEntry` already credits cash (`:920-932`); other paths derive cash from `accountBalanceCents(ledger,'cash')` (`:1272`, `:1439`). Two cash authorities can drift after any ledger-only adjustment. | Replace the manual subtraction with `accountBalanceCents(ledger,'cash')` in `scheduleFuelDelivery`. | Yard order cash equals the ledger cash balance after posting. | Inject a ledger-only cash adjustment; subsequent yard order recomputes from stale `finance.cashCents`. |
| F4 | Low | OPEN (source-verified) | No enforceable yard reserve floor: `orderYardFuel` and the machine refuel branch check only the 2,000 L yard capacity and pending orders (`tools/registry/machinery-logistics.ts:990-997`, `:668-681`); the 5 L reserve is per-machine (`engine/machinery.ts:1115`). Any documentation of a yard reserve is unsupported. | If a reserve is intended, add a `MIN_YARD_DIESEL_L` constant in `engine/fuel-pricing.ts` and a guard in `orderYardFuel`; otherwise document that only machine reserves exist. | A yard order that would drop stock below the published floor returns a specific code. | Drain the yard tank to zero with repeated refuels; no yard-reserve rejection occurs. |

## Now-fixed / resolved since the 2026-11-28 snapshot
None confirmed.

## Re-verification note
Every carried finding was re-checked by direct `src/` reads on 2026-11-29 at `b170effb`. Row line numbers and symbol owners were refreshed against current source. Findings that no longer reproduce are removed from the open set and listed under Now-fixed; partial mitigations are called out in the Status column. No runtime probe was authorized, so no dispatcher success, 365-day terminal state, or persona profitability is claimed. Committed artifacts (`b22a8a34` reports) are dated leads only.
