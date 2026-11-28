# Stage 8 — Interaction with the enterprise (`irrigation_controller`)

**Stage verdict:** pass with documented guardrails. Evidence class for every row below: source-verified unless stated.

## Evidence matrix

| Claim | Source symbol | Evidence | Status |
| --- | --- | --- | --- |
| control Night is a strict no-op | automation.ts#runNightAutomations guards; automation-effects.ts early returns | source-verified | pass |
| downstream seam: `field.pivotUniformityPct` is the tuning delta; `irrigate_run` + `irri | automation-effects.ts#autoIrrigationTuning (lines 325-373) and automation.ts#runNightAutomations (lines 397-521) | source-verified | pass |
| second field/farm control available | state-scoped effect predicates | source-verified | pass |

## Complete trace

- **Control:** A control Night with no asset, no power and no rule leaves field water and uniformity unchanged. The timer work order can deliver water after activation; the controller tuning seam cannot be reached at Night (see finding I-F1). [source-verified]
- **Downstream read:** `field.pivotUniformityPct` is the tuning delta; `irrigate_run` + `irrigate_field` effectData is consumed by crop-completion.ts / crop-zone-commit.ts / machinery-system.ts to apply field water. Tuning is NOT field water. [source-verified]
- **Scoping:** linked assets act only on the linked herd/field; a second herd/field with no release/asset is the control and keeps its state. [source-verified]
- **Failure transparency:** a failed or unpowered asset records a specific execution reason and notice rather than silently claiming service. [source-verified]

## Evidence accounting

- Source-verified: direct reads of `src/farmbench/**` and `lat.md/**` on the current tree.
- Runtime-probed: none (no dispatcher probe authorized).
- Committed-artifact: `CHANGELOG.md` remediation entries are dated context only.
- Historical: prior audit labels were formed only after this source trace; stale claims are listed in `verification.md`.
