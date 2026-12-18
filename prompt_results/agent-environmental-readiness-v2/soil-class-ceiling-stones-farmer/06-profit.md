# Stage 6 - Profit

## Assessment

- The class ceiling is the one grading lever that is now live end-to-end on the
  default farm: it is stamped into stand potential at planting on both paths
  (stage 2), and the opening field is class B (0.85) with A+/A/B+/C land
  purchasable. Choosing ground therefore changes potential by up to 28 points
  (C 0.72 vs A+ 1.0) before management.
- The other three levers are not live on the default path (stages 3-5):
  - compaction neither accrues from zoned wet passes nor prices at zoned
    harvest (H3, C1);
  - stones neither dock zoned lots nor damage the harvester (H1, C1), leaving
    only NAV and the potato/pumpkin bruise overlay;
  - stale lime neither costs at zoned harvest (C1) and zoned lime is free and
    unstamped (H2).
- The agent's levers are therefore asymmetric: buying better-class land pays,
  while avoiding wet passes, stone-picking and keeping lime fresh do not pay
  through harvest on the default farm. Picking still helps NAV; liming still
  lifts zone pH (but not field pH or the lime record).
- A profitable year is not demonstrated. No fixed-seed 365-day run was
  executed in this audit. The only committed 365-day baseline
  (`docs/reference/scripted-year-baseline.json`) is the **standard** ruleset
  (no zones), harvests zero crop lots and is unprofitable on seeds 1-3
  (opening NAV 35,110,638c; terminal 12,064,668c on seed 1). No committed lens
  isolates soil-class or stale-lime effects (committed-artifact; historical
  note from the previous report re-checked against the reference folder).

## What the lens implies

The "ceiling no management can erase" is only half true as implemented: class
is a hard cap (good), but compaction, stones and lime are supposed to be
*partly remediable* costs - and on the default farm they are simply absent.
An agent optimising for the benchmark would learn that wet passes, stones and
lime are free, which is the opposite of the intended lesson. The zoned
settlement gap (C1) is therefore the economically decisive defect, more than
the level of any single constant.

## Assessment of the edge

The grading edge is real only where the whole-field harvest path runs. Until
`settleZonedHarvest` shares the grading fold, stone damage and the lime
lifecycle, a fixed-seed year cannot make inherent soil grading consequential
"regardless of management" - it makes only the class ceiling consequential.

No runtime evidence is claimed: the conclusion is source-verified against
current `src/` plus one committed standard-ruleset baseline.
