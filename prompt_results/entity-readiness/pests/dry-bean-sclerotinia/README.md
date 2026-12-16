# dry_bean_sclerotinia - FarmBench individual-entity readiness audit

Entity: `dry_bean_sclerotinia` disease. Prompt: `prompts/plan-prompt/pest-09-dry-bean-sclerotinia.md`.
Persona record: seed `1` (fixed), ruleset `realism_v1`, canonical opening `standard`,
365-day horizon. No live provider, no dispatcher probe.

## Verdict

- Overall: **Partially functional**
- Technical support: profile registered at 10/28 C, 380 DD, 12-hour wetness,
  3,200c/ac, 0.6 efficacy and 25% max loss on dry bean and sunflower; Sclerotinia
  pressure settles in harvest completion for both hosts, and the shared host group
  drives rotation memory. The degree-day band remains advisory.
- Economic viability: **not established**.

## Stage index (section 3)

All stages with matrices are in [stages.md](stages.md).

| # | Stage | Result |
|---|---|---|
| 1 | Identity and profile | fully functional |
| 2 | Pressure and infection model | fully functional |
| 3 | Advisory-only separation | fully functional |
| 4 | Live settlement path | fully functional |
| 5 | Economic threshold and treatment | fully functional |
| 6 | Crop loss and quality | fully functional |
| 7 | Resistance across seasons | fully functional |
| 8 | Beneficial and wildlife interaction | fully functional |
| 9 | Observation and alerts | fully functional |
| 10 | Failure modes and recovery | fully functional |
| 11 | Profit and repeatability | not verifiable |

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Entity anchors (source-verified)

- `src/farmbench/engine/pests.ts#PEST_PROFILES.dry_bean_sclerotinia`: dry_bean and
  sunflower, 10/28 C, 380 DD, 12 h wetness, 3,200c/ac, 0.6, 0.25.
- `src/farmbench/engine/crop-completion-harvest.ts#sclerotiniaHarvestSettlement`
  resolves the profile for both hosts; `src/farmbench/engine/crop-quality.ts`
  shares the host group.
