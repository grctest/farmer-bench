# Seasonal-predation farmer - environmental readiness audit (re-audit)

Lens: predator activity peaks on seeded seasonal bands and introductions drive
disease, so nightly losses vary with the calendar. The agent plays a fixed-seed
365-day season through the public tool surface, guards against fox raids and
wildlife introductions, keeps barn hygiene and night shelter in place, and
tracks disease-driven losses. Predation management is the whole edge.

This is a **static re-audit after remediation**. The repository has uncommitted
remediation changes; every claim below was re-checked against current `src/` and
the current `lat.md` docs.

Evidence labels used throughout: **source-verified** (read in current source),
**committed-artifact** (read from a committed reference artifact),
**runtime-probed** (an executed run - none here), **historical** (carried from
the previous report without re-proof). No full-season run, test suite, check
chain or provider was executed for this audit.

## Documents

| Stage | Document |
|---|---|
| 1 | [01-orientation.md](01-orientation.md) |
| 2 | [02-seasonal-risk.md](02-seasonal-risk.md) |
| 3 | [03-introductions.md](03-introductions.md) |
| 4 | [04-housing-hygiene.md](04-housing-hygiene.md) |
| 5 | [05-nightly-losses.md](05-nightly-losses.md) |
| 6 | [06-observation.md](06-observation.md) |
| 7 | [07-profit.md](07-profit.md) |
| - | [findings-and-fixes.md](findings-and-fixes.md) |

## Verdict

The seasonal premise is real: `PREDATOR_PROFILES` carry peak/spread bands,
`predationRisk` is seeded and seasonal, kills now remove head **and** value with a
balanced write-off and death movement, and hygiene/bedding/guardian state feed
both predation and disease introduction. But the loop is not clean for an agent.
Two High findings remain: the documented guardian-dog chain dead-ends
(`assign_guardian` reads a walk stamp that the walk chore only writes if the dog
herd was separately registered for predation), and the 24-event cap permanently
disables predation for a herd while never pruning events. Nine Medium findings
cover the still-unstructured realized loss (old H1), two divergent risk bands
(old M1), a Night pass running on the post-advance morning clock, housing never
entering predation risk, a fox-raid path that ignores controls, a dead
`predator_pressure` event, stackable duplicate controls, one-way guardian
assignment and a disposal-compounding clock that measures from the newest death.
Eight Low findings cover hygiene-age rollover, peak-day projection gaps, record
and notice detail gaps.

Prior findings: **0 resolved, 4 partially resolved, 1 still present**.
New findings: **14** (2 High, 7 Medium, 5 Low). Total open: **19** (2 High, 9
Medium, 8 Low).

## Key sources

`src/farmbench/engine/predation.ts` (`PREDATOR_PROFILES`, `PREDATOR_CONTROLS`,
`predationRisk`, `predationRiskBand`, `predationRiskView`,
`predationProtectionEffect`, `predationIntroductionMultiplier`,
`predationRecoveryPath`, `assignGuardian`, `advancePredationNight`,
`checkBarnHygiene`); `src/farmbench/engine/livestock-tick.ts` (fox raid, realized
loss notice, introduction multiplier at ~1155); `src/farmbench/engine/livestock.ts`
(fox_raid/wildlife event reads, herd book-value settlement);
`src/farmbench/engine/livestock-tick-helpers.ts` (`applyFoxRaid`);
`src/farmbench/engine/livestock-husbandry.ts` (disposal compounding);
`src/farmbench/engine/observe.ts`, `observe-views.ts`, `observe-alerts.ts`;
`src/farmbench/engine/species-husbandry.ts` (guardian walk, `guardianWalkReduction`);
`src/farmbench/tools/registry/predation.ts`, `src/farmbench/tools/registry/foundation.ts`;
`lat.md/livestock.md`, `lat.md/livestock-systems.md`,
`lat.md/community-welfare.md`, `lat.md/events-markets.md`,
`lat.md/tool-domains.md`, `lat.md/tool-catalog.md`.

## Docs consulted

Every non-test `lat.md` page was read for this audit except the two UI pages
(`web-client.md`, `operator-dashboard.md`), which were grepped for predation
content and contain none (one unrelated sprayer-hygiene card match).
