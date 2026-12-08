# Manure → digester → power → nutrient seam

Narrow four-domain seam: herd feedstock gates a digester, the digester settles a
flat biogas payment plus a digestate lot, the digestate is applied through the
real soil nutrient writer, and the power-export asset obeys the same lien gate
as every other sale outlet.

- Seed: **42**, ruleset: **current** (repo HEAD), opening scenario: **standard diversified farm**, horizon: **365 days**.
- Runtime behaviour: **not re-probed** (no dispatcher probe authorised).
- Evidence classes used: **source-verified** only, plus **historical** where a prior caveat is re-checked.

## Overall verdict

**Partially functional.** (original verdict -> enhanced verdict: Partially
functional -> Partially functional; all six findings re-verified in current
source, none invalidated, no new finding.)

- Technical support: **Partially functional.** Every stage is exposed and wired
  (registry entry → handler → engine mutation → persisted state), but the
  nutrient hand-off is N-only and not area-normalised, and the advertised
  digester NAV delta disagrees with the NAV the engine actually books.
- Economic result: **Marginal / misleading.** At the minimum 100 head the
  digester is roughly break-even over one season (2,000,000c capital against
  1,000,000c/yr flat revenue and a 1,200,000c structure mark), yet
  `digesterNavDeltaCents` advertises +200,000c. The digestate coproduct is paid
  for in cash, so it is not a free nutrient gain.

## Files

| File | Stage |
|---|---|
| [stage-01-feedstock-gate.md](stage-01-feedstock-gate.md) | Feedstock gate / build |
| [stage-02-annual-settlement.md](stage-02-annual-settlement.md) | Annual biogas settlement |
| [stage-03-digestate-inventory.md](stage-03-digestate-inventory.md) | Digestate as inventory |
| [stage-04-nutrient-handoff.md](stage-04-nutrient-handoff.md) | Nutrient hand-off |
| [stage-05-power-lien.md](stage-05-power-lien.md) | Power export and lien gate |
| [stage-06-recovery-year-boundary.md](stage-06-recovery-year-boundary.md) | Recovery and year boundary |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings |
| [verification.md](verification.md) | Evidence, limits, queries |

## Finding counts

Critical 0 · High 1 · Medium 2 · Low 3 (see [findings-and-fixes.md](findings-and-fixes.md)).

## Enhancement pass

Every finding was re-derived from current source. Counts: 6 confirmed /
0 corrected / 0 invalidated / 0 superseded / 0 new. F1's NAV arithmetic,
F2's nutrient scaling, F4's gross-vs-net overwrite, F5's enabler branch and
F6's unchecked cash credits all still hold at the cited symbols. See
[findings-and-fixes.md](findings-and-fixes.md) and
[verification.md](verification.md#enhancement-pass).
