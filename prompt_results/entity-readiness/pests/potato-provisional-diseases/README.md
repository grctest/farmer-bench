# potato_pvy / potato_blackleg (provisional) - FarmBench individual-entity readiness audit

Entity group: `potato_pvy` and `potato_blackleg` provisional diseases.
Prompt: `prompts/plan-prompt/pest-07-potato-provisional-diseases.md`.
Persona record: seed `1` (fixed), ruleset `realism_v1`, canonical opening `standard`,
365-day horizon. No live provider, no dispatcher probe.

## Verdict

- Overall: **Partially functional**
- Technical support: both keys resolve as separate profiles with their own bands,
  costs, efficacies and max losses; their own source comment states their grade
  effects need a dedicated persisted pressure channel and are not claimed. Late
  blight wins the first-match potato path for settlement, and provisional profiles
  are excluded unless a caller opts in.
- Economic viability: **not established**; no settlement consequence is claimed.

## Stage index (section 3)

All stages with matrices are in [stages.md](stages.md).

| # | Stage | Result |
|---|---|---|
| 1 | Identity and profile | fully functional |
| 2 | Pressure and infection model | partially functional |
| 3 | Advisory-only separation | fully functional |
| 4 | Live settlement path | partially functional |
| 5 | Economic threshold and treatment | fully functional |
| 6 | Crop loss and quality | partially functional |
| 7 | Resistance across seasons | fully functional |
| 8 | Beneficial and wildlife interaction | fully functional |
| 9 | Observation and alerts | fully functional |
| 10 | Failure modes and recovery | fully functional |
| 11 | Profit and repeatability | not verifiable |

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Entity anchors (source-verified)

- `src/farmbench/engine/pests.ts#PEST_PROFILES.potato_pvy` (10/30 C, 420 DD,
  3,800c/ac, 0.55, 0.3) and `.potato_blackleg` (7.2/27 C, 360 DD, 14 h, 3,200c/ac,
  0.5, 0.28), both `provisional: true`.
- Source comment: appended after late blight so potato's first-match infection
  path keeps blight; "their grade effects need a dedicated persisted pressure
  channel and are not claimed."
