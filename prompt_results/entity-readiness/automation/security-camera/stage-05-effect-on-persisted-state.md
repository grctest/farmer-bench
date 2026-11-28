# Stage 5 — Effect on persisted state (`security_camera`)

**Stage verdict:** pass with documented guardrails. Evidence class for every row below: source-verified unless stated.

## Evidence matrix

| Claim | Source symbol | Evidence | Status |
| --- | --- | --- | --- |
| Effect: Night effect is honestly notice-only (`AUTOMATION_SECURITY_MONITORED`). The real value is  | automation-effects.ts#applyAutomationEffect camera branch (lines 528-538); farm-security.ts#theftDeterrenceFactor (lines 425-456); finance/transfers-night.ts (line 173) | source-verified | pass |
| Effect notes are bounded and idempotent | automation.ts#applyAssetEffect / automation-effects.ts | source-verified | pass |
| notice-only kinds are honest | automation-effects.ts camera/generator branches | source-verified | pass |

## Complete trace

- **Effect:** Night effect is honestly notice-only (`AUTOMATION_SECURITY_MONITORED`). The real value is `installedSecurityCameras` (conditionPct > 0 && powerAvailable) → `theftDeterrenceFactor` starting at `CAMERA_LOSS_SHARE = 0.25`, multiplied by active controls and a fresh patrol (0.9) and clamped to [0.05, 1]; `finance/transfers-night.ts` applies it to realized theft loss. [source-verified]
- **Symbol:** automation-effects.ts#applyAutomationEffect camera branch (lines 528-538); farm-security.ts#theftDeterrenceFactor (lines 425-456); finance/transfers-night.ts (line 173); note code `AUTOMATION_SECURITY_MONITORED`. [source-verified]
- **Persisted delta:** `theftDeterrenceFactor` reduces cash lost on a seeded theft night; the same factor is published by `get_automation_status` and `securityStatusView`. [source-verified]
- **Settlement:** any posted ledger entry derives cash from `accountBalanceCents`; no caller price or quantity enters the effect. [source-verified]
- **Notice-only honesty:** the camera/generator effect explicitly states it changes no state by itself; the real seam is elsewhere. [source-verified]

## Evidence accounting

- Source-verified: direct reads of `src/farmbench/**` and `lat.md/**` on the current tree.
- Runtime-probed: none (no dispatcher probe authorized).
- Committed-artifact: `CHANGELOG.md` remediation entries are dated context only.
- Historical: prior audit labels were formed only after this source trace; stale claims are listed in `verification.md`.
