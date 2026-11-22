# Stage 2 — Installation

## Intended behavior

The persona buys lighting, alarms, locks and GPS trackers at the farm sites that need them, paying real cash for stated coverage. `lat.md/land-water.md#Farm security` cites `SECURITY_CONTROLS` and `installSecurityControl` as the published costs/coverage and the purchase path; `lat.md/finance.md#Finance and capital#Ledger` requires every money movement to be a balanced posting.

## What works now

- All four controls install through `install_security_control` in phase M/A/E. Seed-1 probe: lighting `$1,800`, alarm `$2,600`, lock `$450`, GPS `$1,200`; cash fell from `10,000,000` to `9,395,000` cents, exactly the sum charged.
- `installSecurityControl` posts a balanced `repairs`/`cash` entry through `paySecurity` and refreshes `finance.cashCents` from the ledger account balance (`src/farmbench/engine/farm-security.ts#paySecurity:113-131`, `#installSecurityControl:133-188`). This is a real settlement, not a notice.
- Bounds are enforced: unknown control -> `UNKNOWN_PRODUCT`, empty site -> `VALIDATION_ERROR`, 12-control cap -> `RECORD_CAP_EXCEEDED`, insufficient cash -> `INSUFFICIENT_FUNDS` (`src/farmbench/engine/farm-security.ts:140-149`); state invariants validate ids, control ids, site length, condition and bounds (`src/farmbench/engine/state/invariants-extra.ts#assertSecurityState:1204-1240`).
- Security cameras come through the separate capital path `buy_automation` with `assetKind: 'security_camera'` (`src/farmbench/tools/registry/operations.ts:604-628`, `src/farmbench/engine/automation-assets.ts#buyAutomationAsset:207-274`). Probe: `$4,000` charged and one camera installed with `minScale: 0`, so the persona can buy one without a herd or acreage.

## What is broken or missing now

- `siteId` is never checked against `state.fields` or any site registry; only `length === 0` is rejected (`src/farmbench/engine/farm-security.ts#installSecurityControl:142`). Probe: `install_security_control {siteId: 'NO-SUCH-SITE', controlId: 'lock'}` succeeded and recorded `SEC-NO-SUCH-SITE-lock-1`.
- Site has no economic effect. `theftDeterrenceFactor` iterates every control with no site filter (`src/farmbench/engine/farm-security.ts#theftDeterrenceFactor:329-345`), and the catalog's theft loss is a single whole-farm amount (`src/farmbench/engine/finance/transfers-night.ts#theftNight:111-120`). The persona's core premise — protect the sites that need it — cannot be expressed; every purchase is a farm-wide multiplier.
- The tool description (`src/farmbench/tools/registry/farm-security.ts:27-29`) says controls are "priced against expected theft loss" but publishes no price, coverage or power-need numbers; the agent can only learn them by reading design docs, not from the tool surface (see FS-05).
- Powered controls are accepted without a warning. `lighting` and `alarm` require `powerAvailable(state)`, which defaults true but flips false on an outage (`src/farmbench/engine/farm-security.ts:343`, `src/farmbench/engine/power-system.ts#powerAvailable:29-36`). A purchase made during an outage silently contributes nothing until power returns.
- Controls never wear (`conditionPct` stays 100) and `persistenceDays: 365` means they survive the whole single-year horizon; there is no maintenance decision for them, so the "installation" stage has no follow-up obligation.

Fixes are in [findings-and-fixes.md](findings-and-fixes.md), FS-04 and FS-05.
