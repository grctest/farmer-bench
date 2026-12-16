# compost - FarmBench individual-entity readiness audit

Input: `compost` (Compost, 4,200c/acre). Prompt: `prompts/plan-prompt/input-04-compost.md`.
Persona record: seed `1` (fixed), ruleset `realism_v1`, canonical opening `standard`,
365-day horizon. No live provider, no dispatcher probe.

## Verdict

- Overall: **Partially functional**
- Technical support: `AMENDMENT_PROFILES.compost` is an engine profile with a
  catalog row; `applySoilAmendment` charges the ledger, stores a dated capped record
  and supplies uptake 1.04, water holding +0.08 and an 18 kg/ha N credit over 365
  days. An unregistered out-of-window rejection, unpruned expired records and a
  duplicated price authority remain.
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

- `src/farmbench/engine/soil-amendments.ts#AMENDMENT_PROFILES.compost`
  (4,200c/ac, uptake 1.04, water +0.08, N 18 kg/ha); catalog row
  `src/farmbench/catalog/data/products/soil_amendment.json#compost`.
- `#applySoilAmendment`, `#amendmentDurationDays`, `#isActiveAmendment`.
