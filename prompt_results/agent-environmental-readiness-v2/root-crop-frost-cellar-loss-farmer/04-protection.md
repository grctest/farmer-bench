# Stage 4 — Protection

Question: does a clamp or heated store change the persisted condition and measurably avoid the loss?

## What works

- **source-verified** `manage_storage action=protect_clamp` (`src/farmbench/tools/registry/storage.ts:2381`) consumes `protectClampLot` (+0.1 storability to a 0.95 cap, sets `clampCondition: 'protected'`) with one costed ledger posting and no value minting; a second protection is refused (`clampCondition === 'protected'`).
- **source-verified** `store_root_crop` accepts `clampCondition` (protected/warm/wet/frozen) at intake, so a lot can be stored protected directly.
- **source-verified** a protected clamp is skipped by `applyRootFrostExposure`, so protection avoids the loss.

## Gaps

- **source-verified** the `ROOT_FROST_EXPOSURE` notice code maps to `configure_root_store`
  (`src/farmbench/engine/observe-alerts.ts:4445`), but `configure_root_store` is a separate
  root-storage configuration action that does not set `clampCondition: 'protected'` - the
  actions that do are `protect_clamp` and `store_root_crop`. The alert's enabling tool
  cannot fix the alert (prompt's "[Medium]" caveat confirmed).
- Protection is one-time and permanent for the lot's life; there is no winter-long cost or maintenance.

## Fix

- Point the notice at `protect_clamp` (or add clamp protection to `configure_root_store`), and charge a per-night or per-season protection cost.
