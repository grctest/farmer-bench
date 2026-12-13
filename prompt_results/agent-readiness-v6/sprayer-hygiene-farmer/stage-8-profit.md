# Stage 8 - Profit

Fixed setup: seed 42, ruleset `realism_v1`, scenario `farm-year-1y`, horizon 365
days. Runtime not re-probed. Mechanics source-verified; **economics not
established**.

## Reward channels (source-verified)

- Clean changeover keeps efficacy at 1 (`sprayEfficacyMultiplier`,
  `src/farmbench/engine/sprayer-hygiene.ts:886-900`).
- Fresh stock keeps efficacy at 1; aged stock degrades it (`:902-929`).
- Pollinator notice avoids the bloom-spray efficacy cut
  (`src/farmbench/engine/crop-operations.ts:1068-1078`).
- In-buffer, in-window sprays reduce drift deposits and complaints
  (`application-constraints.ts`, `community.ts:789`).

## Penalty channels (source-verified)

- Cleanout 4,000c per change (`sprayer-hygiene.ts:39-41,589-650`).
- Rinsate disposal 1,500c plus up to 25,000c illegal-detection fine
  (`:44-46,699-773`).
- Contamination efficacy debit up to 0.2 (`:50,296-365`).
- Label violations: priced cuts and Night fines (`work-order-label-checks.ts`,
  `compliance-night.ts:18`).
- Neighbour complaints and standing loss (`community.ts:650-682`).

## Repeat and durability

- A second changeover/spray cycle is structurally available (residue is
  rewritten on completion, cleaning clears it, rinsate is per machine/day).
- Terminal state: `computeNav` (`src/farmbench/engine/scoring.ts:1063-1069`),
  `scoreFarmRun` (`:1334`); `assertSprayerHygieneState`
  (`src/farmbench/engine/state/invariants-extra.ts`) guards records.
- No runtime evidence of a second cycle exists in this re-run.

## Why profitability is not concluded

Source proves costs and efficacy effects post to real state; it cannot prove a
365-day hygiene policy nets positive returns. One seed would not establish it.

## Stage verdict

**Not verifiable (economics).** Technical support is partial; persona
profitability is unproven.
