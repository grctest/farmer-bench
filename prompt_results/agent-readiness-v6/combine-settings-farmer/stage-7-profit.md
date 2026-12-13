# Stage 7 - Profit

Fixed setup: seed 42, ruleset `realism_v1`, scenario `farm-year-1y`, horizon 365
days. Runtime not re-probed. Mechanics source-verified; **economics not
established**.

## Reward channels (source-verified)

- Avoiding settings-driven rotor loss protects saleable bushels
  (`src/farmbench/engine/harvest.ts:355-407`).
- Timely calibration removes the 2% base rotor loss
  (`crop-completion-harvest.ts:812-820`).
- A compatible header avoids the 18% mismatch loss
  (`harvest.ts:454-...`); a rock trap avoids the $250 damage bill and two
  downtime days (`harvest.ts:507-540`).

## Penalty channels (source-verified)

- Rotor loss on quantity and cracked-grain dockage on value
  (`harvest.ts:355-407`; `crop-completion-harvest.ts:834-846`).
- Header mismatch loss/dockage with override (`harvest.ts:454`).
- Rock damage, downtime and blocked later orders (`harvest.ts:540-566`).
- Moisture/shatter/delay losses (`crop-completion-harvest.ts:570-607`).
- Wear, breakdown and repair costs in the machinery Night system
  (`machinery-system.ts`).

## Repeat and durability

- A second harvest cycle is structurally available (tools stay in phase, fields
  rotate, machinery persists).
- Terminal NAV and score: `computeNav` (`src/farmbench/engine/scoring.ts:1063-1069`),
  `scoreFarmRun` (`:1334`), settled by `state/nav.ts:59` and
  `persistence/run-store.ts:436`.

## Why profitability is not concluded

Source proves the loss/downtime/repair channels are real, not that a fixed-seed
365-day tuning policy earns positive returns. Because settings are penalty-only
(C32-R2), the tuning policy's best play is the default plus calibration, which
is a narrow edge. No runtime evidence exists in this re-run.

## Stage verdict

**Not verifiable (economics).** Technical support is broad; persona
profitability is unproven.
