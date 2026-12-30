# 1. Identity and profile

## Scope

`auto_scraper` is the single entity under audit. Verify the published profile,
the 20-asset cap, state-derived scale and `get_automation_status` disclosure.

## Source trace

- `AUTOMATION_ASSET_KINDS` (`src/farmbench/engine/automation-profiles.ts:6`)
  includes `auto_scraper`; `AUTOMATION_ASSET_PROFILES.auto_scraper`
  (`automation-profiles.ts:84`) is:
  `{ label: 'Automatic manure scraper', capitalCents: 4_000_000,
  annualMaintenanceCents: 240_000, powerKw: 2, hoursSavedPerDay: 1,
  labourHoursStillRequiredPerDay: 0.25, minScale: 60, scaleBasis: 'head',
  ruleKind: 'overnight_work_continuation' }`. Every number matches the audit
  brief and is read from the profile, not from any tool argument.
- `AUTOMATION_POWER_KW` (`automation-profiles.ts`) is generated from the same
  profile rows, so `automationLoadKw`, `pausedAutomationAssetsForState` and
  `get_automation_status` cannot disagree with the 2 kW profile value.
- `MAX_AUTOMATION_ASSETS = 20` (`src/farmbench/engine/automation-assets.ts:63`);
  `assertLeverageState` (`src/farmbench/engine/state/invariants-extra.ts:393`,
  registered as the `leverage` domain in
  `src/farmbench/engine/state/invariants.ts:156`) throws when
  `assets.length > MAX_AUTOMATION_ASSETS`.
- `scaleFor` (`automation-assets.ts:83`) sums persisted `herd.head` (or
  `field.acres`); `scaleForAsset` (`automation-assets.ts:121`) applies the
  profile's `scaleBasis`, optional `targetSpeciesIds`, optional `needsPivot` and
  an optional `onlyId`. `auto_scraper` has `scaleBasis: 'head'` and no species
  or pivot filter, so the gate counts real livestock head from state.
- `get_automation_status` (`src/farmbench/tools/registry/operations.ts:940`,
  order 78, phase `*`, domain `operations`) publishes `rules`, `ruleAssets`,
  `assetEffects`, `exchange`, `assets` (conditionPct, wornOut, serviceDue,
  enablingTool), `profiles`, `totalLoadKw`, `backupCapacityKw`,
  `loadWithinBackup`, `backupCoversLoad`, `labour`, `service`
  (`automationServiceObservation`), `conditionAlerts`
  (`automationAssetConditionAlerts`) and `security`.
- Registration and reachability: exactly one `get_automation_status` entry in
  `operationsToolEntries`; no placeholder; admitted by `isAgentAdmitted`
  (`src/farmbench/tools/registry.ts:1000`); `availableToolsForState` applies no
  `available`/`prerequisite` filter to it (phase `*`).

## Evidence matrix

| Claim | Evidence | Anchor |
|---|---|---|
| `auto_scraper` is a published asset kind and rule kind | source-verified | `automation-profiles.ts#AUTOMATION_ASSET_KINDS`, `AUTOMATION_ASSET_PROFILES.auto_scraper` |
| Capital 4,000,000¢, maintenance 240,000¢, 2 kW, 1 h saved, 0.25 h required, 60-head minimum, `overnight_work_continuation` | source-verified | `automation-profiles.ts:84` |
| Load is profile-derived (2 kW) | source-verified | `automation-profiles.ts#AUTOMATION_POWER_KW`, `power-system.ts#installedAutomationLoadKw` |
| Asset cap is 20 and invariant-backed | source-verified | `automation-assets.ts#MAX_AUTOMATION_ASSETS`, `invariants-extra.ts#assertLeverageState` |
| Purchase scale is read from persisted herds/fields | source-verified | `automation-assets.ts#scaleFor`, `#scaleForAsset` |
| Status exposes condition, service due, load, rule assets and alerts | source-verified | `operations.ts` `get_automation_status` |
| No caller-supplied economics | source-verified | `buy_automation` generated schema (`assetKind`/`kind`/`linkedId`) and handler |

## Trace: tool → handler → state

- **Public tool/action:** `get_automation_status` (`action: get_automation_status`),
  read-only; generated closed schema (`action` only). No caller economics.
- **Handler:** `operationsToolEntries` entry at order 78 in
  `src/farmbench/tools/registry/operations.ts`.
- **Engine reads:** `automationLoadKw`, `automationLoadWithinBackup`,
  `automationBackupCoversLoad`, `automationLabourHoursForState`,
  `automationServiceObservation`, `automationAssetConditionAlerts`,
  `installedSecurityCameras`, `theftDeterrenceFactor`, `automationRuleAssets`,
  `AUTOMATION_ASSET_PROFILES`, `AUTOMATION_ASSET_EFFECTS`,
  `AUTOMATION_EXCHANGE_CAPABILITIES`.
- **Persisted state:** reads `extendedSystems.automationAssets.assets` and
  `state.automation.rules`; mutates nothing (returns the input `state`).
- **Observation/alert:** the same helpers feed `projectInfrastructureView` →
  `buildObservation`, so card and tool read one authority.

## Judgement

**Pass for identity and profile.** The profile is fully data-driven, the cap is
enforced by a state invariant and the status surface is live. One Low invariant
gap remains: `assertLeverageState` validates kind, condition, install dates and
maintenance stamp, but does not validate automation asset id uniqueness or that
a supplied `linkedId` still resolves to a live herd (AS-L4). The 60-head gate
counts all livestock species because the profile intentionally scopes the
scraper to any manure-producing herd.

## Validation status

- Evidence class: `source-verified`
- Runtime probe: not performed
- Stage verdict: functional (profile + exposure); Low invariant gap recorded
