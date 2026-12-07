# Findings and fixes - egg collector

No runtime probe was run.

| ID | Severity | One line |
|---|---|---|
| EG-F01 | Medium | Automated egg lot is always grade A (or contaminated); shell-quality grade is bypassed |
| EG-F02 | Low | Automated egg lot carries no `origin`/herd traceability stamp |

## EG-F01 - Shell-quality grade bypass (Medium)

- Where: `src/farmbench/engine/automation-effects.ts#autoEggCollection` sets `grade: contaminated ? 'contaminated' : 'A'`, while the manual path uses `eggLotGrade(herd, state)` (`src/farmbench/tools/livestock/registry-livestock.ts`) which returns `B` when the laying flock's shell quality is below 80 and distinguishes `free-range A`.
- Impact: a flock with poor shell quality (a real persisted state that the manual path prices down) books premium-grade eggs through the collector. Sale still applies `eggShellQualityMultiplier` from the lot grade, so the automation is strictly more valuable than the manual collect for the same flock - an economic asymmetry.
- Fix: compute the grade with the same `eggLotGrade` authority (extract it to the engine if the tool layer owns it), and keep the contamination/quarantine override.
- Positive regression: shell quality 70 -> auto lot grade `B` with the same price multiplier as a manual lot.
- Negative regression: healthy shell quality 96 -> `A`/`free-range A` exactly as manual.

## EG-F02 - Missing origin stamp (Low)

- Where: same lot constructor: manual lots carry `origin: { herdId, day, yearIndex }`; the automated lot does not.
- Impact: traceability (recall, food-safety source) is weaker for automated lots.
- Fix: stamp `origin` with the contributing herd ids (or a synthetic `AUTO-EGG` origin naming the day's herds).
- Positive regression: an automated lot can be traced to its herd(s) like a manual lot.
- Negative regression: no change to quantities or value.
