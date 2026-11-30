# Stage 4 — Mitigation (flood-emergency farmer)

Verdict: **Partial** — responses mutate state, but protection is one night and the playbook is blanket (`F-04`, `F-05`).

## What works

- **[S]** `respondToIncident` (`emergency-response.ts:348+`) posts real costs and calls `applyPlaybookAssetEffect:171-206`; the targeted `protect_flood_assets` path stamps `floodSafe`/`floodProtected` through `infrastructure-assets.ts#protectAssetsFromFlood:1320-1365`.
- **[S]** `F-04` partial mitigation: `floodProtectedThroughDay`/`floodProtectedYearIndex` and `lastFloodDamageEventId` were added since the prior audit, so protection is at least recorded.

## What is broken / missing for an AI agent

- **[S]** `F-04`: `applyFloodAssetExposure:1407-1450` clears the protection flags on first use and explicitly discards the through-day (`void _through`), so a protected asset is damaged on the second night of a multi-night flood. `respondToIncident` refuses duplicate actions (`:336-338`), so the agent cannot renew protection.
- **[S]** `F-05`: playbook `move_machinery`/`sandbag` protect **all** assets (`:176-195`); `pump` costs 3,000 cents (`:51`) with no effect branch.

## Fix

Honour `floodProtectedThroughDay` until it expires, allow priced renewal, and scope playbook effects to chosen asset ids with a real `pump` effect.

## Evidence

[S] `src/farmbench/engine/emergency-response.ts:51,171-206,336-338,348+`, `src/farmbench/engine/infrastructure-assets.ts:1320-1365,1392-1500`, `src/farmbench/engine/events.ts:833-856`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **One-night protection (`F-04`), blanket playbook (`F-05`)** against current source: stage 'Mitigation'. Governing symbols re-verified in `src/`: `COLD_STORE_FLOOD_DAMAGE_FACTOR`, `COLD_STORE_FLOOD_PROTECTION_FACTOR`, `compoundLossFactor`, `REPLANT_SEED_UNITS`. Leading caveat: [High] the 1-day condition proxy lens, one-shot incident loss and one-night flood protection remain.
