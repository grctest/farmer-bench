# Stage 1 - Identity and profile

**Verdict: Fully functional.**

Basis: seed `farmbench` · ruleset `realism_v1` · standard opening (10,000,000¢) ·
horizon 365 days / 1,460 ticks · no runtime probe (not re-probed).

## Evidence matrix

| Element | What the source shows | Evidence class |
|---|---|---|
| Tool/schema | `buy_automation` is generated from the fallback vocabulary; description "Purchase and install a capital automation asset after a scale gate", phase `M/A/E`. `get_automation_status` is a `*` read tool. No capital or maintenance argument is declared anywhere. | source-verified |
| Registration / availability predicate | `operationsToolEntries` registers both tools; no `available` predicate, no `prerequisite`, no opening-state gate, not in a phase-locked set. | source-verified |
| Handler | Buy: `src/farmbench/tools/registry/operations.ts#operationsToolEntries` (order 76). Status: same file (order 78). | source-verified |
| Engine mutation | `src/farmbench/engine/automation-profiles.ts#AUTOMATION_ASSET_PROFILES` is the sole profile authority; `src/farmbench/engine/automation-assets.ts` re-exports it. | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/automation.ts#runNightAutomations` reads the profile through `assetForRule`, `automationLabourHoursForState` and `chargeAutomationAnnualMaintenance`. | source-verified |
| Persisted state / invariants | Optional `extendedSystems.automationAssets.assets`; cap validated by `src/farmbench/engine/state/invariants-extra.ts#assertLeverageState` against `MAX_AUTOMATION_ASSETS`. | source-verified |
| Observation | `src/farmbench/engine/observe-views.ts#projectAutomationView` publishes kind, label, kW, rule kind, hours saved and still-required hours per asset; `get_automation_status` publishes `profiles`. | source-verified |
| Ledger / NAV settlement | Profile capital is posted by `buyAutomationAsset` and priced into NAV by `src/farmbench/engine/scoring.ts#automationCapitalCents`; maintenance is posted by `chargeAutomationAnnualMaintenance`. | source-verified |
| Exact source symbol | `AUTOMATION_ASSET_KINDS`, `AUTOMATION_ASSET_PROFILES`, `AutomationAssetProfile`, `MAX_AUTOMATION_ASSETS`, `scaleFor`, `scaleForAsset` | source-verified |
| Evidence class | All rows source-verified; runtime not re-probed. | source-verified |

## Trace

- **Tool / schema.** `buy_automation` (`operations`, action `buy_automation`,
  phase `M/A/E`) and `get_automation_status` (`operations`, phase `*`). The
  generated `buy_automation` schema keeps `action` and `assetKind` after
  `mutationToolArgKeys` narrowing; `kind` and `linkedId` are dropped from the
  provider-visible schema even though the handler reads them (see SC-17 for the
  same narrowing on `set_automation`).
- **Registration / availability.** Exactly one registry entry each
  (`grep security_camera` finds no shadow entry). Reachable from the opening
  state: no prerequisite domain, no phase lock beyond `M/A/E`.
- **Handler.** `buyAutomationAsset` resolves the profile by kind and echoes
  `capitalCents`, `annualMaintenanceCents`, `powerKw`, `hoursSavedPerDay` and
  `hoursStillRequiredPerDay` from the profile, never from the caller.
- **Engine mutation.** None in this stage; identity is static data.
- **Scheduler / Night caller.** Night consumes the same profile rows through
  `assetForRule` (rule kind) and `chargeAutomationAnnualMaintenance` (annual
  maintenance).
- **Persisted state / invariants.** Assets are an optional extended-systems
  collection; the invariant hub enforces the 20-asset cap and validates that
  `kind` is a published kind and `conditionPct` is in 0..100.
- **Observation.** `get_automation_status` publishes `profiles`,
  `totalLoadKw`, `backupCapacityKw`, `loadWithinBackup`, `labour` and
  `conditionAlerts`; the observation infrastructure slice publishes the same
  rows through `projectAutomationView`.
- **Ledger / NAV.** Capital 400,000¢ is the purchase posting and the NAV basis;
  annual maintenance 30,000¢ is the yearly posting.
- **Exact source symbol.** See the matrix row.
- **Evidence class.** source-verified; runtime not re-probed.

## Stage checks

| Check | Result |
|---|---|
| `AUTOMATION_ASSET_KINDS` contains `security_camera` | PASS (`automation-profiles.ts:15`) |
| Profile is 400,000¢ capital, 30,000¢/yr maintenance, 0.5 kW, 0.1 h/day saved, 0 h/day still required, min scale 0 acres, rule `security` | PASS (`automation-profiles.ts:154-164`) |
| `MAX_AUTOMATION_ASSETS = 20` | PASS (`automation-assets.ts:58`), enforced on buy and in the invariant hub |
| `scaleFor` counts head/acres from persisted state (never a caller value) | PASS (`automation-assets.ts:78-108`); `scaleForAsset` applies species/pivot filters |
| `get_automation_status` exposes condition, due service and load | PASS (`operations.ts:899-918`) |
| Every number is profile-derived | PASS: the buy result reads the profile; no cost key is declared in the schema |

## Notes

- The profile label is `Yard security camera`, while the audit prompt calls the
  asset "Security camera". Naming only; no gate depends on the label.
- `scaleBasis: 'acres'` with `minScale: 0` makes the scale gate vacuous for this
  asset (still computed from real field acreage). That is the published
  profile, not a defect.
