# biochar - FarmBench individual-entity readiness audit

Input: `biochar` (Biochar, 9,800c/acre). Prompt: `prompts/plan-prompt/input-05-biochar.md`.
Persona record: seed `1` (fixed), ruleset `realism_v1`, canonical opening `standard`,
365-day horizon. No live provider, no dispatcher probe.

## Verdict

- Overall: **Partially functional**
- Technical support: `AMENDMENT_PROFILES.biochar` is an engine profile with a
  730-day authored duration that survives the year boundary; application supplies
  uptake 1.07 and water holding +0.12. An unregistered out-of-window rejection,
  unpruned expired records and a duplicated price authority remain.
- Economic viability: **not established**.

## Stage index (section 3)

All stages with matrices are in [stages.md](stages.md).

| # | Stage | Result |
|---|---|---|
| 1 | Identity and catalog | fully functional |
| 2 | Purchase and inventory | fully functional |
| 3 | Application mechanics | fully functional |
| 4 | Best and worst use | fully functional |
| 5 | Enterprise interaction | fully functional |
| 6 | Observation and alerts | fully functional |
| 7 | Failure modes and recovery | partially functional |
| 8 | Profit and repeatability | not verifiable |

[findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Entity anchors (source-verified)

- `src/farmbench/engine/soil-amendments.ts#AMENDMENT_PROFILES.biochar`
  (9,800c/ac, uptake 1.07, water +0.12); catalog row
  `src/farmbench/catalog/data/products/soil_amendment.json#biochar`.
- `#amendmentDurationDays` and `#isActiveAmendment` preserve the 730-day record.
