# Stage 4 — Deterrence

**Result: Partially functional.** `theftDeterrenceFactor` is the single live authority from controls to realized loss, but one of its documented inputs (patrol) never applies in settlement (S-H1).

## Evidence matrix

| Gate | Detail | Source | Evidence |
| --- | --- | --- | --- |
| Single authority | `theftDeterrenceFactor(state, siteId?)` is the only control-to-loss link | `src/farmbench/engine/farm-security.ts:466-503` | source-verified |
| Camera share | factor starts at `CAMERA_LOSS_SHARE = 0.25` when a serviced, **powered** camera exists, else 1 | `farm-security.ts:62-63`, `:473`; `automation-assets.ts:332-340` | source-verified |
| Control share | each live, powered, in-date control multiplies `1 − coverage × condition/100` | `farm-security.ts:476-492` | source-verified |
| Patrol share | `0.9` only when a fresh patrol stamp exists for the supplied site | `farm-security.ts:493-500` | source-verified |
| Exposure share | multiplied by `theftExposureFactor` (failed fence/gate) | `farm-security.ts:86-95`, `:501` | source-verified |
| Clamp | final factor clamped to `[0.05, 1]`, rounded to 3 decimals | `farm-security.ts:502` | source-verified |
| Live consumer | `theftNight` multiplies the severity loss by the factor | `src/farmbench/engine/finance/transfers-night.ts:204-212` | source-verified |
| Status consumer | `securityStatusView` publishes the factor (with site) and exposure | `farm-security.ts:507-557`; `tools/registry/farm-security.ts:119-138` | source-verified |
| No stacking mint | the clamp bounds stacking; the 12-control cap bounds records | `farm-security.ts:56-60`, `:502` | source-verified |

## Trace

Theft event at the Night tick → `theftNight` → `theftDeterrenceFactor(next)` → cameras (powered) × controls (live) × patrol (only with site) × exposure → clamp → loss = severity × factor. A duplicate install is refused per site/control, so coverage cannot be stacked without paying for another record; stacking is bounded by 12 records and the 0.05 floor.

## Finding S-H1 (High)

As in stage 3: the patrol multiplier is dead at settlement because no site id is passed. Every other deterrence input is live and changes persisted cash loss; the patrol is the one advertised control that is notice-only.

## Assessment

Cameras are correctly power-gated (an outage with a failed generator removes their share), controls are power-gated, and the exposure factor makes a failed gate/fence materially worse. The clamp and cap keep deterrence from being unbounded.
