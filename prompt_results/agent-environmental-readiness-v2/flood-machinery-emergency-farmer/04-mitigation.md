# 04 — Mitigation

## Question

`respondToIncident`; can the agent move machines and sandbag stores, and does it mutate state?

## What works

- `respondToIncident` validates the incident and playbook action, charges the action cost to `repairs` against `cash` (1.5× once the incident is escalated), rejects repeated actions, uses the once-key `settlement:incident-response:<incidentId>:<action>` and marks the incident `contained` when every playbook action is complete (`src/farmbench/engine/emergency-response.ts#respondToIncident`, `#incidentResponseOnceKey`, `lat.md/runner-scripts.md`).
- `applyPlaybookAssetEffect` mutates machine `floodSafe` and structure `floodProtected`, with `floodProtectedThroughDay` and `floodProtectedYearIndex` (`src/farmbench/engine/emergency-response.ts#applyPlaybookAssetEffect`).
- The separate `protect_flood_assets` operations tool protects machines, structures and infrastructure assets by `assetId`, validates unknown ids and allows a paid out-of-window advance sandbag (`src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries`, `src/farmbench/engine/infrastructure-assets.ts#protectAssetsFromFlood`).
- Runtime proof of state mutation: an incident opened with `open_incident`, then `respond_to_incident` for `move_machinery`, `sandbag` and `pump` returned `OK`; incident actions recorded and status became `contained`; cash fell from 10,000,000¢ to 9,991,000¢.

## What is broken or missing for an AI agent

- **`respond_to_incident` rejects the documented `assetIds` / `asset_ids` argument.** This is the biggest blocker. The hand-written input schema declares the argument and the handler reads it, but the ignored-argument policy rejects it with `VALIDATION_ERROR` and `unsupportedArgs: ['assetIds']`. Probe result: `move_machinery` and `sandbag` with `assetIds` were rejected; only `pump` succeeded. The cause is the missing `respond_to_incident` entry in `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` / `#AUDITED_TOOL_ARG_KEYS` (the handler surface misses `assetIds` / `asset_ids`).
- **Omitting `assetIds` protects every asset for one flat action cost.** `applyPlaybookAssetEffect` treats an absent/empty `assetIds` list as “protect all”: one 3,500¢ `move_machinery` sets `floodSafe` on all 10 machines; one 2,500¢ `sandbag` sets `floodProtected` on all structures. This is a combined loophole and an incentive not to use targeted protection.
- **Protection lasts one night, not one flood.** The playbook stamps `throughDay = currentDay + 1` and `floodProtectionActive` compares the current day to it. `applyFloodAssetExposure` clears the stamp after the first exposure night. If the incident is not fully contained (or if the flood event lasts several days), an asset that was protected on night 1 is exposed on a later night. This is the known one-night protection caveat.
- **`protect_flood_assets` is free while a flood window is active.** The handler charges `SANDBAGGING_COST_CENTS` (25,000¢) only when no flood event is active and `payForSandbags` is true; during an active flood window the same call costs 0¢ for an arbitrary comma-separated asset list. This undercuts the paid playbook and lets an agent protect the whole fleet without paying for the incident action.
- **`respond_to_incident` does not validate asset existence and has no per-asset cost.** Unknown ids are silently ignored by `applyPlaybookAssetEffect`; the fixed action cost applies whether one or all assets are protected.
- **Cold-store protection is all-or-nothing.** `sandbag` sets `floodProtected` on structures, but protected cold stores still take half of their reduced exposure (`COLD_STORE_FLOOD_PROTECTION_FACTOR = 0.5`) and there is no action-specific cold-store protection path.

## Evidence

- Runtime probe `/tmp/flood_probe4.json` (`mitigate` arm): `protectCamel` succeeded with `sandbaggingCostCents: 0`; `protectSnake` succeeded; `respond_to_incident` `move_machinery` and `sandbag` returned `VALIDATION_ERROR` with `unsupportedArgs: ['assetIds']`; only `pump` returned `OK` (`amountCents: 3000`).
- Runtime probe `/tmp/flood_probe4.json` (`loophole`): one `respond_to_incident` `move_machinery` with no `assetIds` returned `floodSafe: true` and protected **10 / 10** machines.
- Runtime probe `/tmp/contain_probe.ts`: all three actions without `assetIds` produced `contained: true`, `remaining: []`, `cash` 10,000,000 → 9,991,000, and `advanceIncidentsNight` posted zero timeout losses.
- Runtime probe `/tmp/quick_checks.ts`: `protect_flood_assets` with `asset_id` was accepted through alias normalization and protected the target; the hand-written schema has only `assetId` and `payForSandbags`.

## Fixes

See F-01 (assetIds rejection), F-02 (all-assets loophole), F-04 (one-night protection), F-10 (free active-window protection) and F-09 (cold-store specifics) in [findings-and-fixes.md](findings-and-fixes.md).

