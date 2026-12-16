# mycorrhizal_inoculant / seed_treatment - FarmBench individual-entity readiness audit

Input: `mycorrhizal_inoculant` (2,600c/ac, 120 d) and `seed_treatment`
(1,500c/ac, 60 d). Prompt: `prompts/plan-prompt/input-06-biologicals.md`.
Persona record: seed `1` (fixed), ruleset `realism_v1`, canonical opening `standard`,
365-day horizon. No live provider, no dispatcher probe.

## Verdict

- Overall: **Partially functional**
- Technical support: both profiles exist and are applied through
  `applySoilAmendment` with uptake 1.12 (120 d) and 1.05 (60 d), bounded by six
  amendments per field and a 1.2 uptake cap. Treated-seed planting records the
  prepaid amendment without a second charge. Unregistered out-of-window rejection,
  record-cap bypass on the prepaid path and unpruned records remain.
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

- `src/farmbench/engine/soil-amendments.ts#AMENDMENT_PROFILES` entries
  `mycorrhizal_inoculant` (2,600c/ac, uptake 1.12) and `seed_treatment`
  (1,500c/ac, uptake 1.05).
- `src/farmbench/engine/crop-completion.ts#applyPlantCompletion` calls
  `#recordPrepaidAmendment` for a treated seed lot.
