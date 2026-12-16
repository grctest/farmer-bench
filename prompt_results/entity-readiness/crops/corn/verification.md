# Verification - corn

## What was read
- All non-test Markdown under `lat.md/` (excluding `lat.md/tests/**` and `lat.md/.cache/**`),
  root `README.md` and `CHANGELOG.md`, read once and reused.
- `prompts/plan-prompt/crops-01-corn.md` in full.
- Source anchors cited per stage: `catalog/data/crops/corn.json`,
  `catalog/data/crops/corn_early.json`, `catalog/schemas.ts`, `catalog/crops.ts`,
  `catalog/seed-populations.ts`, `engine/yield.ts`, `engine/varieties.ts`,
  `engine/specialty-contracts.ts`, `engine/harvest.ts`, `engine/harvest-moisture.ts`,
  `engine/drying.ts`, `engine/storage-logistics.ts`, `engine/market-sale-paths.ts`,
  `engine/elevator.ts`, `engine/grade-discounts.ts`, `engine/scoring.ts`,
  `engine/timing-curves.ts`, `engine/crop-completion.ts`, `engine/scheduler/*`.

## Evidence used
- Persona record: seed `1`, ruleset `realism_v1`, canonical opening `standard`,
  horizon 365 days. This is a declared configuration, not a run.
- Committed artifact: `docs/reference/scripted-year-baseline.json` (unprofitable on
  all three seeds) is cited only as dated evidence for the economics caveat.

## What was not done
- No `bun test`, no full check chain, no live model provider, no dispatcher probe
  (no operator authorization was given). All behavioural claims are therefore
  source-verified rather than runtime-probed.

## Result
- Overall verdict: **Partially functional**.
- Technical support: complete shared loop, provisional magnitudes.
- Economic viability: not established (CR-05).
