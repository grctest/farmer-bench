# Stage 7 - Profit: does avoiding smoke pay?

Verdict: **NOT DEMONSTRATED**. No fixed-seed 365-day run was executed
("runtime not re-probed"); this is source-derived economics.

## What the source implies

- Smoke lowers honey gain through the forage factor (`apiary-quality.ts`
  62-75, 434; `bees.ts` 1295-1318) and lowers contract fees through the
  settlement forage scale (`bees.ts` 1728-1749).
- Taint downgrades honey: any taint drops A to B (0.9), >8 to C (0.72), >=25
  to processing (0.4) (`apiary-quality.ts` 146-169), priced at sale through
  `gradeMultiplier` (`market-sale-paths.ts` 740-744).
- Remediation is priced: 1,200c per 25-point clean-store action
  (`registry-livestock-bees-actions.ts` 1475-1543), so an agent can decide
  whether the grade recovery is worth it.
- The per-tick accrual (F40-01) makes smoke far more punishing than a per-day
  reading of the same function, so the current economics overstate the cost of
  a smoky day.

## Why it is not demonstrated

- No deterministic apiary-focused 365-day driver was run; the published
  reference year is a scripted crop-and-layer run (`README.md` 3-5).
- The taint rate is unit-ambiguous (F40-01) and the in-field pollination factor
  ignores smoke (F40-02), so a measured profit would not isolate the intended
  smoke model.
- Smoke events are seeded and infrequent (0.12/year), so one 365-day run may
  contain none.

Verdict: the chain is live and consequential, but a reward for avoiding smoke
is **not proven**. Runtime behavior: not re-probed.
