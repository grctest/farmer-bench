# Stage 5 — Deterrence math (v4)

**Works now.** `theftDeterrenceFactor(state)` (`src/farmbench/engine/farm-security.ts:345-376`) combines the four control profiles multiplicatively, applies the seven-day patrol recency, gates powered controls/cameras on power availability, and clamps to `[0.05, 1]`. The probe confirmed the factor is published in status.

**Fixed since v3.** Same-site control installs no longer collide (`uniqueNoticeId`, `:163`), so the factor math is no longer perturbed by duplicate records. Site validation at install/patrol/alarm (`:153,209,247`) keeps the control set clean.

**Still-open.** FS-04 residual: the factor is whole-farm with no `siteId` parameter and no per-site exposure. FS-06: an installed security camera contributes only while `conditionPct > 0` (`src/farmbench/engine/automation-assets.ts:306-314`), and nightly wear (`src/farmbench/engine/automation.ts:200-220`) silently drops the factor without a `service_automation` alert. Source-verified, runtime not re-probed.

**Fix.** Add a camera-wear observation alert and optionally site-scope the factor; see `findings-and-fixes.md#FS-04/#FS-06`.
