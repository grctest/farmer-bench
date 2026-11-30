# Stage 6: Cash interplay — input-bulk-buyer-farmer

## Stage verdict

Partially functional (High IB-02, Medium IB-05)

## Scope and gates

| Gate | Current status | Evidence class |
|---|---|---|
| Exposed | Obligation + finance + credit reads | source-verified |
| Reachable | Active domains | source-verified |
| Executed | `upcomingObligationItems`/`accrueInterest` live | source-verified |
| Effective | No inventory carry cost (IB-02); input_delivery not payable (IB-05) | source-verified |
| Observable | Payable wall excludes prepaid inputs | source-verified |
| Settled | Modeled interest is real; carry is narrative | source-verified |
| Repeatable | No carry cycle | source-verified |

## Trace (source-verified)

Prepaid inputs, payable-wall visibility and operating-line interest are live, but no per-lot-per-day inventory carrying cost exists in any Night pass (IB-02), and `input_delivery` is absent from `PAYABLE_SCHEDULED_KINDS` (IB-05), so prepaid bulk buys never appear on the payable wall.

## Positive path

A term-ordered input appears with a due day and held stock accrues a carry debit.

## Negative / guard path

A prepaid-only order shows no payable item and no inventory incurs carry (IB-02/IB-05).

## Exact source symbols

- `engine/finance-system.ts#createFinanceSystem`
- `engine/finance/obligations-night.ts#PAYABLE_SCHEDULED_KINDS#upcomingObligationItems`
- `engine/finance.ts#accrueInterest`
- `engine/credit.ts#creditDecision#creditRatePct`
- `engine/scoring.ts#FORCED_LIQUIDATION_HAIRCUTS`

## Stage finding

**IB-02 (High), IB-05 (Medium):** free carry and missing payable item.

## Evidence labels

All claims above are **source-verified** from a direct current-source read. No **runtime-probed** claim is made; no fixed-seed dispatcher probe was authorized.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) IB-02, IB-05 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/finance-system.ts#INVENTORY_CARRY_RATE_PER_DAY`, `src/farmbench/engine/finance-system.ts#INVENTORY_CARRY_MAX_CENTS_PER_NIGHT`.
Changed files: `src/farmbench/engine/finance-system.ts`, `src/farmbench/engine/machinery.ts`, `src/farmbench/engine/systems.ts`, `src/farmbench/engine/finance/obligations-night.ts`. Historical stage analysis above is retained; no runtime probe was run.
