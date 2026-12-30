# Stage 02 — Purchase and scale gate

**Verdict: Fully functional (source-verified).**

## Evidence matrix

| Claim | Source symbol | Evidence class |
|---|---|---|
| Tool `buy_automation` (order 76, domain `operations`, phase M/A/E) routes to engine purchase | `src/farmbench/tools/registry/operations.ts` (name `buy_automation`) | source-verified |
| Engine rejects `SCALE_NOT_MET`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`, duplicate `ALREADY_INSTALLED`, unknown kind | `src/farmbench/engine/automation-assets.ts#buyAutomationAsset` | source-verified |
| Scale is computed from real persisted field acres | `automation-assets.ts#scaleForAsset` → `#scaleFor` | source-verified |
| 60-acre gate is the profile `minScale` (not a caller value) | `automation-profiles.ts#AUTOMATION_ASSET_PROFILES` | source-verified |
| ID minted as `AUTO-ASSET-<n>` from persisted high-water sequence | `automation-assets.ts#buyAutomationAsset` (`nextSequenceAfter('AUTO-ASSET', assets, state.programsState.funds['automation_asset_seq'])`) | source-verified |
| Ledger posts `equipment` debit / `cash` credit once; cash recomputed from ledger | `automation-assets.ts#buyAutomationAsset` → `postLedgerEntry` / `accountBalanceCents` | source-verified |
| Failed purchase returns original state (posts nothing) | `automation-assets.ts#buyAutomationAsset` early returns before ledger | source-verified |
| Generator install seam only runs for `generator_auto_transfer` | `automation-assets.ts#buyAutomationAsset` terminal branch → `power-system.ts#installGenerator` | source-verified |
| Cap = 20 installed assets | `automation-assets.ts#MAX_AUTOMATION_ASSETS` | source-verified |

## Complete trace

1. `availableToolsForState` admits `buy_automation` in Morning/Afternoon/Evening
   (no domain prerequisite, no state predicate).
2. `validateToolArgs` closes the schema to `{action, kind, assetKind, linkedId,
   dry_run}` (`input-schema-fallbacks.json#tools.buy_automation`). Handler
   `invoke` reads `assetKind|kind` and `linkedId`, then calls
   `buyAutomationAsset(state, kind, linkedId, state.clock)`.
3. `buyAutomationAsset` gate order: unknown kind → `UNKNOWN_PRODUCT`;
   `auto_feeder` missing herd → `VALIDATION_ERROR`; linked id existence
   (skipped for farm-wide kinds `grain_dryer_controller`, `security_camera`,
   `generator_auto_transfer` via `linkedIdIgnored`); duplicate kind/link →
   `ALREADY_INSTALLED`; `scaleForAsset(state, kind, linkedId) < minScale` →
   `SCALE_NOT_MET`; `assets.length >= 20` → `RECORD_CAP_EXCEEDED`; cash <
   capital → `INSUFFICIENT_FUNDS`.
4. Pass path constructs `AUTO-ASSET-<n>`, stamps `installedYearIndex` /
   `installedDay` from `state.clock`, `conditionPct: 100`, posts
   `Automation purchase: Grain dryer controller` to the ledger, rebuilds
   `finance.cashCents` from the ledger, persists the sequence under
   `programsState.funds['automation_asset_seq']`, appends the asset to
   `extendedSystems.automationAssets.assets`, returns `{ok, costCents, state}`.
5. `buy_automation` handler returns `OK` with profile-derived `costCents`,
   `capitalCents`, `annualMaintenanceCents`, `powerKw`, `hoursSavedPerDay`,
   `hoursStillRequiredPerDay`.
6. Refusal path maps `ALREADY_INSTALLED` → `PRECONDITION_FAILED` and returns
   `reason`, `capitalCents`, `annualMaintenanceCents`, `powerKw`, `minScale`,
   `scaleBasis`, `currentScale`, `enablingTool`.

## Reachability of the 60-acre gate (fixed profile)

- Opening field `F-001` is 40 acres. `create_lease` on a catalog parcel
  (e.g. `river_bottom_80`, 80 acres) materialises a new field (and `buy_land`
  does too for an unheld parcel); `scaleForAsset` then reaches ≥60 acres
  (40 + 80 = 120). The gate is reachable without hidden state. Note: buying
  `river_bottom_80` at its catalog 520,000¢/ac = 41,600,000¢ is beyond the
  10,000,000¢ opening cash even with the 60 % LTV floor, so `create_lease` is
  the practical opening path.
- `linkedId` on a `grain_dryer_controller` purchase is accepted but ignored by
  the effect (`linkedIdIgnored`); it is not required.

## Finding

- `GDC-F2` (Low): on `SCALE_NOT_MET` the refusal names `get_automation_status`
  as `enablingTool`; that read-only tool cannot add acres. The actionable path
  (`create_lease` / `buy_land`) is not named. See `findings-and-fixes.md`.
