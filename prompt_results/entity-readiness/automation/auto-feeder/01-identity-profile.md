# 1. Identity and profile

## Scope

`auto_feeder` is the single entity under audit. Verify the published profile,
the 20-asset cap, state-derived scale and `get_automation_status` disclosure.

## Source trace

- `AUTOMATION_ASSET_KINDS` (`src/farmbench/engine/automation-profiles.ts`) lists
  `auto_feeder` first; `AUTOMATION_ASSET_PROFILES.auto_feeder` is
  `{ label: 'Automated feed delivery', capitalCents: 2_500_000,
  annualMaintenanceCents: 180_000, powerKw: 3, hoursSavedPerDay: 1.5,
  labourHoursStillRequiredPerDay: 0.5, minScale: 40, scaleBasis: 'head',
  ruleKind: 'auto_feeder' }`. Every number in the audit brief matches the
  profile; no tool argument can override any of them.
- `AUTOMATION_POWER_KW` is derived from the same profile rows (no second
  hand-edited table).
- `MAX_AUTOMATION_ASSETS = 20` (`src/farmbench/engine/automation-assets.ts`);
  `assertLeverageState` in `src/farmbench/engine/state/invariants-extra.ts`
  enforces `assets.length > MAX_AUTOMATION_ASSETS` as a state invariant.
- `scaleFor(state, 'head' | 'acres', filter)` counts `herd.head` or
  `field.acres` from persisted state; `scaleForAsset` narrows by
  `targetSpeciesIds`, `needsPivot` and an optional `onlyId`.
- `get_automation_status` (`src/farmbench/tools/registry/operations.ts`, order
  78, phase `*`) publishes `assets` (conditionPct, wornOut, serviceDue,
  enablingTool), `profiles`, `rules`, `ruleAssets`, `assetEffects`,
  `totalLoadKw`, `backupCapacityKw`, `loadWithinBackup`, `backupCoversLoad`,
  `labour`, `service` (`automationServiceObservation`), `conditionAlerts`
  (`automationAssetConditionAlerts`) and `security`.
- Status tool reachability: registered once in `operationsToolEntries`, not a
  placeholder, admitted by `isAgentAdmitted`, and `availableToolsForState` does
  not gate it (no domain prerequisite, phase `*`).

## Evidence matrix

| Claim | Evidence | Anchor |
|---|---|---|
| `auto_feeder` is a published asset kind and rule kind | source-verified | `automation-profiles.ts#AUTOMATION_ASSET_KINDS`, `AUTOMATION_ASSET_PROFILES` |
| Capital 2,500,000¢, maintenance 180,000¢, 3 kW, 1.5 h saved, 0.5 h required, 40-head minimum | source-verified | `AUTOMATION_ASSET_PROFILES.auto_feeder` |
| Rated load is profile-derived | source-verified | `automation-profiles.ts#AUTOMATION_POWER_KW` |
| Asset cap is 20 and invariant-backed | source-verified | `automation-assets.ts#MAX_AUTOMATION_ASSETS`, `invariants-extra.ts#assertLeverageState` |
| Scale is read from persisted herds/fields | source-verified | `automation-assets.ts#scaleFor`, `#scaleForAsset` |
| Status exposes condition, service due and load | source-verified | `operations.ts` `get_automation_status` |
| No caller-supplied economics | source-verified | `buy_automation` schema (`assetKind`/`kind`/`linkedId`) and handler |

## Judgement

**Pass for identity and profile.** The profile is fully data-driven and the
status surface is live. One integrity gap: `assertLeverageState` validates each
asset's kind, condition, install date and maintenance stamp, but does not
validate automation asset id uniqueness or that `linkedId` resolves to a live
herd (AF-L5). The `auto_feeder` scale basis is species-agnostic: any livestock
head counts toward the 40-head gate, while the effect feeds any linked herd.

## Validation status

- Evidence class: `source-verified`
- Runtime probe: not performed
- Stage verdict: functional (profile + exposure); Low invariant gap recorded

**Post-remediation (2026-12-30):** AF-L5 implemented — `assertLeverageState`
now rejects duplicate asset ids and any `auto_feeder` without a live linked
herd. Verified by `tests/unit/engine/auto-feeder-readiness.test.ts`.
