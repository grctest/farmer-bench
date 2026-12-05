# 4 Daily life loop — owner fatigue/injury (operational scope only)

Evidence: source-verified. Household draw/illness narrative out of scope per prompt §5.

| Element | Exact source | Effect |
|---|---|---|
| Fatigue/injury advance | `wellbeing-system.ts#advanceOwnerWellbeing:79`, `#ownerInjuryProbability:207` (base+fatigue/sleepDebt/overnight, cap 0.5 in lat `community-welfare#Owner wellbeing`) | Night labour pass calls it (`labor-system.ts:437,475,925,1423`) |
| Exposure attribution | `owner-exposure.ts#appendOwnerExposure:54`, `#OWNER_CAPABILITY_TOOLS:138` (bin_entry, spray_field→chemical, harvest_field→heavy_machinery, manage_livestock→livestock), `#resolveOwnerExposure:164` choke | Dispatcher blocks listed tools when capability in `blockedCapabilities` → `OWNER_CAPABILITY_BLOCKED` w/ no-crew alternatives `get_owner_status/rest_until_fit/end_day` (`dispatcher.ts:1229-1263`, `tool-codes.ts:152-155`) |
| Registration guard (SOLO-03) | `assertCapabilityToolsRegistered:148-158` via `installedRegisteredToolNames()` | Throws `TypeError` if a mapped tool is unregistered; called from `resolveOwnerExposure`/`requiredOwnerCapability:174,182`. Caveat: if names not yet installed it returns without setting validated flag (retry later) — source-sound, but throw site in dispatcher pre-handler path would surface as harness error, not a tool rejection (verification.md) |
| Recovery | `OWNER_RECOVERY_DAYS:523` = 7/21/45; `OWNER_IMMOBILE_DAYS` 4/14/30 (`:530`); `ownerCapacityMultiplier:544` 0 immobile → ramp | `isOwnerUnavailable:575` gates scheduler/activation/herd-work (`scheduler/index.ts:292,879,2079`) |
| Exposure consumption | `consumeOwnerExposure:80` called Night (`labor-system.ts:612`) after hazard roll (`ownerExposureHazard:112`, multiplier ≤4) | injury cause/severityBoost recorded on seam |
| Sick pay (settlement only) | `ownerDisabilitySickPayDueCents:656`, `postOwnerDisabilitySickPayOnce:605` stamp-guarded once/night, 15000c/day after 7-night wait | cash/other_income balanced posting; capacity readout clamps same amount (`capacity.ts:434-440`) |

No-hire recovery: `rest_until_fit` (`labor.ts:842`, available only while owner unavailable `:846-850`) is intercepted in dispatcher (`dispatcher.ts:1517-1570`): dry_run rejected, sleeps via `advanceSleepDays` with critical-alert wake + horizon clamp, returns guidance + `clampedToDays` when clamped. Defect SOLO-V6-02: requested nights = `Math.min(30, Math.max(2, recoveryNights))` (`:1542-1545`) while severity-3 recovery is 45 nights — one call cannot reach fit; agent must re-call (recoverable, disclosed via `clampedToDays` + remaining recovery in guidance, but name/promise "until fit" overstates one call).
