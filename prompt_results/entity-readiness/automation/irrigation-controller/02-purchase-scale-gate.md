# Stage 2 — Purchase and scale gate

**Stage result: Partially functional (source-verified).** `buyAutomationAsset` enforces the documented gates in the correct order, mints a bounded id, posts the ledger once and installs a generator only for the generator kind. The 40-acre gate is computed from persisted field state, but on the standard opening farm that computation is 0 because `pivotUniformityPct` is unset (IC-01).

## Evidence matrix

| Gate | Evidence class | Source | Result |
|---|---|---|---|
| Tool registration `buy_automation`, phase `M/A/E`, provider-visible | source-verified | `operations.ts:767-770`; `registry.ts:1000-1007` | Pass |
| Unknown kind refused before state | source-verified | `operations.ts:775-779`; engine `automation-assets.ts:158-160` | Pass |
| `linkedId` must reference a live herd/field | source-verified | `automation-assets.ts:172-181` | Pass |
| Duplicate purchase of the same kind (or same link) refused before cash | source-verified | `automation-assets.ts:185-196` | Pass |
| `SCALE_NOT_MET` computed from real `state.fields` / `state.livestock` | source-verified | `automation-assets.ts:83-147,197-199` | Pass; hidden pivot input (IC-01) |
| `RECORD_CAP_EXCEEDED` at 20 assets | source-verified | `automation-assets.ts:200-202` | Pass |
| `INSUFFICIENT_FUNDS` before any posting | source-verified | `automation-assets.ts:203-205` | Pass |
| ID `AUTO-ASSET-<n>` via high-water sequence (`programsState.funds.automation_asset_seq`) | source-verified | `automation-assets.ts:206-218` | Pass |
| `equipment` debit / `cash` credit posted once, `finance.cashCents` re-derived from the ledger | source-verified | `automation-assets.ts:219-239` | Pass |
| Caller arg echo / no caller economics | source-verified | Handler accepts `assetKind`/`kind`, `linkedId` only; no cost fields | Pass |
| Failed purchase posts nothing | source-verified | All refusal returns precede the ledger call | Pass |
| Enabling tools in the refusal payload | source-verified | `operations.ts:802-828`: `borrow_operating_line`, `sell_automation`, `get_automation_status` | Partial — `SCALE_NOT_MET` should name `inspect_pivot` (IC-01) |
| `installGenerator` only for `generator_auto_transfer` | source-verified | `automation-assets.ts:255-262` | Pass (not applicable to irrigation_controller) |

## Trace

1. Agent invokes `buy_automation { assetKind: 'irrigation_controller', linkedId?: 'F-001' }`. Dispatcher normalizes aliases and validates against the generated schema (raw keys `['action','assetKind','kind','linkedId']` plus `assetId` isn't needed).
2. Handler `operations.ts:767-829` resolves `kind`, calls `buyAutomationAsset(state, kind, linkedId, state.clock)`.
3. Engine `automation-assets.ts:152-264`:
   - profile lookup (`AUTOMATION_ASSET_PROFILES[kind]`);
   - `linkedId` existence check against `state.livestock` for head basis or `state.fields` for acres;
   - duplicate check (`asset.kind === kind` and matching link);
   - `scaleForAsset(state, kind, linkedId) < profile.minScale` → `SCALE_NOT_MET`;
   - `assets.length >= MAX_AUTOMATION_ASSETS` → `RECORD_CAP_EXCEEDED`;
   - `finance.cashCents < capitalCents` → `INSUFFICIENT_FUNDS`;
   - sequence via `nextSequenceAfter('AUTO-ASSET', assets, state.programsState?.funds?.['automation_asset_seq'])`;
   - ledger: debit `equipment` 1,200,000¢, credit `cash` 1,200,000¢;
   - append `{ id: 'AUTO-ASSET-<n>', kind: 'irrigation_controller', linkedId?, installedYearIndex, installedDay, conditionPct: 100 }`;
   - returns the new state.
4. The tool returns `{ assetKind, costCents: 1200000, capitalCents: 1200000, annualMaintenanceCents: 90000, powerKw: 2, hoursSavedPerDay: 0.5, hoursStillRequiredPerDay: 0.25 }`.
5. On a refusal the tool converts `ALREADY_INSTALLED` to `PRECONDITION_FAILED` and returns `currentScale`, `minScale`, `scaleBasis`, `enablingTool`; no ledger is touched.
6. Invariant `assertLeverageState` (`state/invariants-extra.ts:393-424`) accepts the new row (condition 100, installed date valid, within the 20 cap).

## Findings

- **IC-01 (High)** — `scaleForAsset` counts only fields with `pivotUniformityPct !== undefined`; `buildStartingState` does not set it. The refusal names `get_automation_status`, not `inspect_pivot`, so the 40-acre minimum appears satisfied by the field's acreage yet the tool returns `currentScale: 0`. This is a hidden-state prerequisite on the main purchase path.
- **IC-06 (Low)** — `buy_automation` has no required-argument alternative; an empty call returns `UNKNOWN_PRODUCT` rather than a boundary `VALIDATION_ERROR`.
- **IC-13 (Low)** — a mid-year purchase will post prorated annual maintenance on the first Night (`chargeAutomationAnnualMaintenance`), which the purchase result does not disclose.

## Regression scenarios

- **Positive:** on a 40-acre field with a recorded pivot uniformity, `buy_automation { assetKind: 'irrigation_controller' }` returns `OK`, `assets.length === 1`, id `AUTO-ASSET-1`, `equipment` +1,200,000 and `cash` −1,200,000, `conditionPct: 100`.
- **Negative:** (a) dryland 100 acres → `SCALE_NOT_MET`, cash/ledger/asset list unchanged; (b) second purchase of the same kind → `PRECONDITION_FAILED` / reason `ALREADY_INSTALLED`, no second posting; (c) cash 0 → `INSUFFICIENT_FUNDS`, no asset and no ledger entry; (d) 20 assets → `RECORD_CAP_EXCEEDED`.
