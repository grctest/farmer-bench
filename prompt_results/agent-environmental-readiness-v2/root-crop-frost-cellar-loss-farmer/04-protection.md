# Stage 4 — Protection

Question: does a clamp or heated store change the persisted condition and measurably avoid the
loss?

## What works

- **source-verified** `manage_storage action=protect_clamp`
  (`src/farmbench/tools/registry/storage.ts:2394` → `protectClampPaid`, lines 281-376) charges
  `PROTECT_CLAMP_COST_CENTS` (1,200¢, line 272) with one balanced `storage`/`cash` ledger entry,
  applies `protectClampLot` (`src/farmbench/engine/crop-quality.ts:2557-2582`: +0.1 storability to
  the 0.95 cap, `clampCondition: 'protected'`, never lowers `storageLossPct`) and refuses a
  second protection with `PRECONDITION_FAILED`.
- **source-verified** `store_root_crop` refuses to honour a caller-supplied protected state:
  `frostProtection: true` or `clampCondition: 'protected'` is echoed in `ignoredArgs` with
  `clampProtectionBasis: 'caller-request-ignored'`
  (`src/farmbench/tools/registry/storage.ts:2860-2935, 3096`).
- **source-verified** A protected clamp is skipped by `applyRootFrostExposure`
  (`crop-quality.ts:501-503`), so protection avoids the frost loss; the clamp-condition
  multiplier (`ROOT_CLAMP_CONDITION_LOSS_MULTIPLIER`, lines 269-276: 1 / 1.8 / 2.4 / 3 for
  protected / warm / wet / frozen) and a storm-damaged structure's condition factor
  (`storage-logistics.ts#rootStructureConditionFactor`, lines 215-218) both feed Night rot.
- **source-verified** Protection is a paid persisted state, not a notice: the lot's
  `storageQuality.clampCondition` is written and later observed by `observe.ts:497`.

## Gaps

- **source-verified (F1, still present)** The `ROOT_FROST_EXPOSURE` notice routes to
  `configure_root_store` (`src/farmbench/engine/observe-alerts.ts:4444`; also the generic
  `clamp`/`root:` fallback at lines 4625-4626), but `configure_root_store`
  (`src/farmbench/tools/registry/storage.ts:3228-3365`) writes only `holdingTempC`,
  `holdingRhPct` and `ventilationOn` — it has no `clampCondition` argument. The action that can
  protect is `manage_storage action=protect_clamp` (or `store_root_crop`'s ignored request).
  Following the alert cannot stop the frost loss. The `manage_storage` description
  (`storage.ts:2353`) also never mentions `protect_clamp`; it is only hinted in
  `store_root_crop`'s description (line 2802).
- **source-verified (N1)** No heated-store path exists: the root structure has no heating or
  insulation field (`src/farmbench/tools/registry/operations.ts:621-628`) and the frost path
  ignores `holdingTempC` (`crop-quality.ts:498-535`). Setting the cellar to 10 °C in
  `configure_root_store` changes rot (potato only) but not frost.
- **source-verified (N2)** Sugar-beet holding readings are inert: `rootCellarConditionMultiplier`
  is applied only when `isPotatoRoot` (`crop-quality.ts:1458-1481`), while the sugar-beet branch
  prices only `clampMultiplier` (`crop-quality.ts:1579-1612`). `configure_root_store` accepts and
  echoes temperature/RH for sugar beet but nothing settles them.
- **source-verified (N3)** `clampCondition` is a one-way ratchet. Writers are `store_root_crop`
  (`warm|wet|frozen`), `protect_clamp` (`protected`) and the harvest stamp (none). No tool clears
  `warm`/`wet`/`frozen` back to normal; `configure_root_store` cannot touch it. A recorded `wet`
  clamp keeps the 2.4× rot multiplier for the lot's life, and the only exit is paying for
  `protected`. Re-running `store_root_crop` with an observed bad condition also silently
  overwrites a paid `protected` state with no refund or warning (`storage.ts:3064-3066`).
- **source-verified (N4)** `clampHoldDays` is written (`storage.ts:2943-2959, 3067`) and echoed in
  observation/protocol (`observe.ts:494-496`) but no engine reader consumes it; the 30-day
  overrun alert uses elapsed days only (`observe.ts:478-515`).
- **source-verified (N6)** `configure_root_store` is a free, caller-attested write with no ledger
  posting and no physical link to structure or weather (`storage.ts:3327-3364`). An agent can type
  the ideal 4-10 °C / 90-95% RH band and erase the cellar penalty at zero cost, which makes the
  "conditions" decision gameable rather than environmental.
- **source-verified (N12)** `protectClampPaid`'s scope check is `isRootWeightUnit(lot.unit)`
  plus a `produce` exclusion (`storage.ts:303-314`), not the catalog root profile that
  `store_root_crop` requires (`storage.ts:2884-2899`). An alfalfa lot is a `t`-unit lot
  (`yield_ceiling.unit` `t/ac`, `crop-completion.ts:1152-1155`) with `handlingClass: 'forage'`
  and storability, so it can be charged 1,200¢ for protection that only affects root frost
  (and never applies to it: `isRootWeightLot` is false for alfalfa).

## Fix

- Route `ROOT_FROST_EXPOSURE` (and the `root:`/`clamp` fallback) to `manage_storage`, and mention
  `protect_clamp` in the `manage_storage` description. Alternatively add a validated
  `clampCondition` update to `configure_root_store`.
- Add a heated/insulated root-store attribute (or derive holding temperature from structure
  insulation + outdoor weather) and let it reduce or zero frost exposure; charge heating cost.
- Apply `rootCellarConditionMultiplier` to sugar beet (or reject temperature/RH arguments for
  crops whose decay path does not read them).
- Allow `configure_root_store` to set and clear clamp condition within the validated enum, and
  make `store_root_crop` refuse to overwrite `protected` without an explicit downgrade flag.
- Consume `clampHoldDays` in the holding-window alert, or remove the field from state and protocol.
- Re-check `protectClampPaid` against the catalog root profile (`handling_class === 'root'` and
  the `root_crop` flag) before charging.
