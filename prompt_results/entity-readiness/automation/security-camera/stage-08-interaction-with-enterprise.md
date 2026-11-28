# Stage 8 — Interaction with the enterprise (`security_camera`)

**Stage verdict:** pass with documented guardrails. Evidence class for every row below: source-verified unless stated.

## Evidence matrix

| Claim | Source symbol | Evidence | Status |
| --- | --- | --- | --- |
| control Night is a strict no-op | automation.ts#runNightAutomations guards; automation-effects.ts early returns | source-verified | pass |
| downstream seam: `theftDeterrenceFactor` reduces cash lost on a seeded theft night; the | automation-effects.ts#applyAutomationEffect camera branch (lines 528-538); farm-security.ts#theftDeterrenceFactor (lines 425-456); finance/transfers-night.ts (line 173) | source-verified | pass |
| second field/farm control available | state-scoped effect predicates | source-verified | pass |

## Complete trace

- **Control:** A control Night with no asset, no power and no rule leaves theft loss at the baseline factor 1. With a serviced, powered camera, a seeded theft night settles a reduced loss; a field/farm with no camera is the control. [source-verified]
- **Downstream read:** `theftDeterrenceFactor` reduces cash lost on a seeded theft night; the same factor is published by `get_automation_status` and `securityStatusView`. [source-verified]
- **Scoping:** linked assets act only on the linked herd/field; a second herd/field with no release/asset is the control and keeps its state. [source-verified]
- **Failure transparency:** a failed or unpowered asset records a specific execution reason and notice rather than silently claiming service. [source-verified]

## Evidence accounting

- Source-verified: direct reads of `src/farmbench/**` and `lat.md/**` on the current tree.
- Runtime-probed: none (no dispatcher probe authorized).
- Committed-artifact: `CHANGELOG.md` remediation entries are dated context only.
- Historical: prior audit labels were formed only after this source trace; stale claims are listed in `verification.md`.
