# Stage 4 — Protection

## Question

Does a clamp or heated store change the persisted condition and measurably avoid the loss?

## What the code does

- `src/farmbench/tools/registry/storage.ts:289` — `protectClampPaid` (`manage_storage action=protect_clamp`):
  charges `PROTECT_CLAMP_COST_CENTS = 1_200` once, calls `protectClampLot` (storability +0.1 to the 0.95 cap,
  `clampCondition: 'protected'`), posts one ledger entry and returns `PRECONDITION_FAILED` on an
  already-protected lot (idempotent, no second charge).
- `src/farmbench/tools/registry/storage.ts:3056` — `store_root_crop`: accepts `clampCondition` only for
  `warm|wet|frozen`; a requested `protected` or `frostProtection: true` is ignored and echoed in
  `ignoredArgs`, with `clampProtectionBasis: 'caller-request-ignored'`.
- `src/farmbench/tools/registry/storage.ts:3487` — `configure_root_store`: only writes
  `holdingTempC`, `holdingRhPct` and `ventilationOn`. It does **not** read `clampCondition` or
  `frostProtection`, so those arguments are silently dropped.
- `src/farmbench/engine/crop-quality.ts:505` — `applyRootFrostExposure` returns the lot unchanged when
  `quality.clampCondition === 'protected'`.
- `src/farmbench/engine/observe-alerts.ts:5607` — the `ROOT_FROST_EXPOSURE` notice/alert names
  **`configure_root_store`** as the enabling tool, and the notice message says "re-clamp or sell before
  further loss".

## Runtime probe (seed 1, day 276, `tMinC = -6.8 °C`)

- `manage_storage {action: 'protect_clamp', lotId}` → `OK`, `costCents: 1200`, `storability: 0.95`,
  `clampCondition: 'protected'`, `clampProtectionBasis: 'paid'`.
- Same frost night with the protected lot: quantity 1,000 → 1,000, `storageLossPct` 0, **0** notices.
  (`protect-clamp-then-frost-night`, `noticeCount: 0`).
- `configure_root_store {lotId, temperatureC: 7, relativeHumidityPct: 92, clampCondition: 'protected', frostProtection: true}`
  → `OK`, data has no protection field, lot `clampCondition` stays `null`
  (`configure_root_store-cannot-protect`).
- `store_root_crop {..., clampCondition: 'protected', frostProtection: true}` → `OK`,
  `clampProtectionBasis: 'caller-request-ignored'`, `ignoredArgs: ['frostProtection','clampCondition']`,
  `clampCondition: null` (`store_root_crop-ignores-protection`).
- `configure_root_store` on a stored lot (hold temp/RH) persists `holdingTempC`/`holdingRhPct`; the Night
  cellar multiplier then reads them for potato (see [02-exposure.md](02-exposure.md)).

## Verdict

**Works, with a misleading recovery hint.** The paid `protect_clamp` path is real: it changes the persisted
condition, charges once, and measurably blocks the frost loss on the same night.

The defect (already called out in the prompt) is the seam the agent is pointed at:

- The `ROOT_FROST_EXPOSURE` notice is the only signal the agent gets, and both the notice and
  `observe-alerts.ts` say the recovery tool is `configure_root_store`. That tool has no way to set clamp
  protection, so an agent following the hint loops on a no-op.
- A lot that took the loss is told to "re-clamp or sell"; the actual working actions are
  `manage_storage action=protect_clamp` and `sell_spot` (see [05-profit.md](05-profit.md)).

## Fix

- `src/farmbench/engine/crop-quality.ts:538` (notice construction) and
  `src/farmbench/engine/observe-alerts.ts:5607`: change `enablingTool` from `'configure_root_store'` to
  `'manage_storage'` (or `'manage_storage action=protect_clamp'` if the hint format allows an action —
  `noticeEnablingTool` validates `tool action: x` references).
- Optional: add a `protectClamp` boolean shorthand to `configure_root_store` that delegates to
  `protectClampPaid`, so the existing hint becomes honest rather than repointing it.
- `src/farmbench/tools/registry/storage.ts:3487`: `configure_root_store` should reject or echo
  `clampCondition`/`frostProtection` in `ignoredArgs` instead of dropping them silently (it currently returns
  no `ignoredArgs`, unlike `store_root_crop`).

