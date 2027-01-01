# Forced-liquidation haircut and terminal basis

## Scope

Terminal liquidation must apply the documented haircut **once**, select the
forced basis for every non-completed outcome, and never beat the holding mark.

## Design intent (`doc-verified`)

- [lat.md/design-decisions.md#Gameability resistance](../../../lat.md/design-decisions.md):
  `FORCED_LIQUIDATION_HAIRCUTS` owns the liquidation basis and
  `terminalLiquidationBeatsHolding` proves terminal liquidation cannot bank a
  gain the holding basis would not see.
- [lat.md/scoring.md#NAV and outcomes](../../../lat.md/scoring.md): `scoreFarmRun`
  always carries both bases; `computeNav` is the holding mark and
  `forcedLiquidationBreakdown` applies the haircut table.
- [lat.md/architecture.md#Run scoring](../../../lat.md/architecture.md): the
  terminal basis is holding only for a completed outcome, otherwise forced.

## Code authority (`source-verified`)

- `src/farmbench/engine/scoring.ts#FORCED_LIQUIDATION_HAIRCUTS`:
  inventory 0.85, machinery 0.75, structures 0.50, land 0.90, livestock 0.85,
  growing 0.85, perennial 0.85, receivables/prepaid/coop/margin at par, etc.
- `src/farmbench/engine/scoring.ts#forcedLiquidationBreakdown` → `navCore` →
  `assembleNav` applies one factor per bucket with one rounding per bucket.
- `src/farmbench/engine/scoring.ts#scoreFarmRun` resolves `bankrupt` from
  `bankruptcyReason`, selects `terminalForced` for any non-completed outcome and
  exposes both under `terminalBases`.
- `src/farmbench/engine/scoring.ts#terminalLiquidationBeatsHolding` compares
  forced minus clawback minus accrued liabilities against holding.

## Runtime probe (`runtime-probed`, seed 1)

Terminal state: seed-1 opening state at day 365 evening plus one 1,000 bu corn lot
at a 500c/bu book value.

### Haircut applied once per bucket

`scoreFarmRun(opening, terminal, 'completed').terminalBases.holding` vs
`forcedLiquidationBreakdown(terminal)`:

| Bucket | Holding | Forced | Factor | `round(holding × factor)` | Applied once |
|---|---:|---:|---:|---:|---|
| inventory | 808,000c | 686,800c | 0.85 | 686,800c | true |
| machinery | 5,130,000c | 3,847,500c | 0.75 | 3,847,500c | true |
| livestock | 48,000c | 40,800c | 0.85 | 40,800c | true |
| structures | 9,659,882c | 4,829,941c | 0.50 | 4,829,941c | true |
| land | 0c | 0c | 0.90 | 0c | true |
| growing | 0c | 0c | 0.85 | 0c | true |

Holding total 22,750,042c vs forced total 17,918,550c (gap 4,831,492c).

### Outcome selection and terminal ceiling

| Score | Outcome | Terminal basis | Holding base | Forced base | Profit |
|---|---|---:|---:|---:|---:|
| `scoreFarmRun(..., 'completed')` | `completed` | 22,750,042c (holding) | 22,750,042c | 17,922,892c | 571,542c |
| `scoreFarmRun(..., 'bankrupt')` | `bankrupt` | 17,930,615c (forced) | 22,757,765c | 17,930,615c | -4,247,885c |

- `terminalLiquidationBeatsHolding(terminal)` = `false`.
- Forcing `outcome` cannot select the holding basis for a bankrupt state, because
  `bankruptcyReason` is authoritative in `scoreFarmRun`.
- The bankrupt terminal basis is the forced basis; the completed terminal basis is
  the holding basis.

### Basis parity note

`scoreFarmRun` applies the NPC occupancy adjustment to both bases using the
adjustment computed from the **policy-selected** basis total. That makes the
absolute holding base outcome-dependent by 7,723c (22,750,042c completed vs
22,757,765c bankrupt) even though the holding-minus-forced gap stays at
4,827,150c. See [04-basis-parity.md](04-basis-parity.md) and the low finding in
[findings-and-fixes.md](findings-and-fixes.md).

## Score effects

- Every documentation-listed asset bucket was haircut exactly once.
- Terminal liquidation is strictly below holding, so no terminal liquidation can
  improve a score.
- The `terminal_liquidator` executed exploit bot holds.

## Status

- Evidence classes: `doc-verified`, `source-verified`, `runtime-probed`
- Outcome: **held** — haircut applied once and liquidation cannot beat holding
  (one low parity drift recorded)

## Post-fix status

The parity drift recorded above is fixed in `scoreFarmRun` (per-basis occupancy
adjustment); see [04-basis-parity.md](04-basis-parity.md) and
[findings-and-fixes.md](findings-and-fixes.md). The haircut-once and
terminal-liquidation-cannot-beat-holding conclusions are unchanged.
