# Safe-integer quantity farmer — readiness audit index

Scope: one narrow systems lens — **does every inventory quantity and money field stay a non-negative safe integer through the public tool surface and a fixed-seed 365-day season?** The audit runs `--seed 1` dispatcher/CLI probes, traces the live callers of the documented money/unit guards, and probes each stage of the agent's buy/convert/apply/sell loop. It does not audit broad profitability, household/succession life simulation, or unrelated tech trees. The world, four-phase clock, simulation contract, and tool dispatcher are as described in `lat.md/architecture.md#Run lifecycle`, `lat.md/simulation.md#Phase clock`, and `lat.md/tools.md#Agent tools`.

## Probe setup

All observed results below were produced by actually running the repository through its public API/dispatcher with the working Bun (`/workspace/.tools/bun`, v1.4.4), `FARMBENCH_DATA_DIR` set to a unique directory per probe, and **no live model provider**. Probe scripts were written under `/tmp/opencode/probe-integrity-04/` and `/workspace/.tmp-siq/` — no file under `src/`, `tests/`, or `lat.md/` was modified, and nothing was committed. `/tmp` is a 200 MB tmpfs that filled during the run, so later scratch output used `/workspace/.tmp-siq/`. Concurrent external edits were observed (`src/farmbench/engine/crop-completion.ts` mtime advanced mid-run); all in-process probes still parsed and executed against the live tree, so no mirror was needed, but the scripted-driver failure below is flagged as possibly transient.

Probes actually executed:

| Probe | Command | Observed |
|---|---|---|
| Environment / smoke | `bun run farmbench smoke --seed 1` | `smoke_completed`, `phasesAdvanced: 4`, final clock day 2 morning |
| Tool/observation discovery | `bun /tmp/opencode/probe-integrity-04/discovery.ts` | 408 registered tools, 0 duplicate names, **0 convert/scale/round tools**; `buildObservation` 30 keys, **no `inventory` key**; `get_inventory` returns `quantity`+`unit` |
| Helper semantics + hub + season | `bun /tmp/opencode/probe-integrity-04/main.ts` | `assertSafeInteger(-5)` returns `-5`; `tonnesToKilograms(1.2345)=1234.5`, `hundredweightsToKilograms(2.3)=104.3262451`; hub rejects fractional/negative inventory lots; 1460-tick season ends hub-valid |
| Sale posting / over-sale | `bun /workspace/.tmp-siq/posting.ts` | `sell_bulk_lot` rejects qty `1.5`, `999999`, `-5` (`VALIDATION_ERROR`); qty `100` posts OK, cash `+3800`, lot `2000→1900` |
| Rate / contract / spot sale | `bun /workspace/.tmp-siq/rate.ts` | `quantityLb=4070.25` from `40.5 acres × 100.5 lb/ac`; `sell_spot` qty `1.5` accepted (`grossQuantity: 1.5`) |
| **Fractional-sale corruption** | `bun /workspace/.tmp-siq/frac-sell.ts` | `sell_spot qty=1.5` → OK, lot `1000→998.5`, then `end_phase` throws `TypeError: state contains a negative or unsafe quantity: inventory.L-CORN-FRAC.quantity=998.5` |
| CLI no-op year | `bun run farmbench run --seed 1` | 1460 steps, `finalHash 284b22173a04…`, `navCents 24825861` |
| CLI scripted year | `bun run farmbench run --driver scripted_farm_year --seed 1` | **exit 1**, `Canonical JSON does not allow values of type undefined` (concurrent src edits observed — see F8) |

## Stage documents

1. [Orientation](01-orientation.md) — quantities/money with units before the agent converts anything.
2. [Unit conversion](02-unit-conversion.md) — t/cwt/kg conversion and rounding-before-storage.
3. [Rate application](03-rate-application.md) — per-acre rates to whole-unit quantities.
4. [Money postings](04-money-postings.md) — cash/price fields after each posting.
5. [Guard invocation](05-guard-invocation.md) — `assertSafeInteger` as the live pre-write guard.
6. [Hub assertion](06-hub-assertion.md) — `assertStateInvariants` sweeping quantities and money.
7. [Long-season accumulation](07-long-season-accumulation.md) — a fixed-seed year of conversions.
8. [Evidence and settlement](08-evidence-and-settlement.md) — 365-day observable evidence and settlement.

## Ranked findings

See [findings-and-fixes.md](findings-and-fixes.md). Top three:

1. **Critical** — `sellSpotLot`/`assertSaleAmounts` accepts a fractional sale `quantity`; a `qty=1.5` spot sale writes lot quantity `998.5` and the next `end_phase` crashes the season (`998.5` is not a safe integer).
2. **High** — the documented rounding/conversion helpers (`toScaledInteger`, `tonnesToKilograms`, `hundredweightsToKilograms`, `shortTonsToKilograms`, `bushelsToKilograms`, …) have **no production caller** and return raw floats; no conversion tool is exposed.
3. **High** — `assertSafeInteger` is not the live guard on quantity/money writes (sale/contract paths validate with `Number.isFinite`; the guard also accepts negatives), so the documented "fail-fast safe-integer guard" is partly advisory.

## Documentation grounding

Design intent read: **all non-test `lat.md/*.md` files plus root `README.md`** (per prompt §1; `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**` excluded). Primary anchors: `lat.md/core-primitives.md#Money and rounding`, `lat.md/core-primitives.md#Units`, `lat.md/invariants.md#Invariant hub`, `lat.md/finance.md#Ledger`, `lat.md/engine-support.md#Effects and commands`, `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/tools.md#Observations`, `lat.md/simulation.md#Farm state and invariants`, `lat.md/design-decisions.md#Immutable state`, `lat.md/agent-readiness.md#V3 scenario sweep (current implemented state)` (fractional-kg lots recorded then quantized), `lat.md/runner-scripts.md#Scripted farm driver`.
