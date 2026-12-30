# Prompt: The flood-machinery emergency farmer

Audit of `prompts/environmental-prompts/48-flood-machinery-emergency-farmer.md` against the current tree on 2026-12-28. Scope: one 365-day season through the public tool surface, focused only on floodwater threatening equipment and cold stores, incident response, and the resulting NAV.

**Implementation status (2026-12-30): Green — the flood emergency loop is implemented and verified end-to-end through the public tool surface. All findings F-01 through F-13 are implemented; see the Implementation status table in [findings-and-fixes.md](findings-and-fixes.md) and the post-implementation verification log in [verification.md](verification.md).**

## Verdict

**Green — the flood emergency loop is live, consequential, and agent-ready end-to-end.**

- Floods are real state mutations: a natural flood event auto-opens a `flood` incident and `applyFloodAssetExposure` damages exposed machinery, structures (including `coldStore` structures), and infrastructure assets; the condition/resale write-downs reach NAV, and unresolved incidents post `losses`/cash charges at Night.
- The original audit's blockers have been resolved: `assetIds` targeting is accepted and required for flood machinery/sandbag actions, omitting it no longer protects the fleet, protection spans the linked event, the trigger is weather-gated, the next-night response window is preserved, and infrastructure protection horizons are enforced.
- Cold-store flood damage now spoils stored lot contents and publishes the damaged cold-store ids and value loss.

## Implementation highlights

- `respond_to_incident` accepts `assetIds` / `asset_ids` and requires explicit targets for flood `move_machinery` / `sandbag`; unknown ids are rejected and targeting charges a per-asset component.
- Natural flood rolls are gated by a live 48-hour / 7-day rain and saturated-soil band (`floodLiveBandForState`); `get_extreme_outlook` publishes the `inundation-band` live band.
- Flood protection spans the linked event expiry, the next-night response window is preserved, stale infrastructure stamps are cleared, and flood exposure uses the calibrated `EVENT_MAGNITUDES` band.
- Cold-store flood exposure spoils stored lot contents and reports the damaged cold-store ids/values; active-window protection is priced per asset and capped per call.
- `flood_response` / `flood_neglect` lifecycle drivers exercise mitigation vs. neglect, and the static machine lens is explicitly labelled a proxy.

## Primary findings

| Severity | Finding |
|---|---|
| High | `respond_to_incident` rejects `assetIds` / `asset_ids`; targeted machinery and sandbag actions are unreachable through the public tool. |
| High | Omitting `assetIds` protects every machine or every structure for one flat playbook cost. |
| High | Flood trigger is not weather-derived; `major_flood` has no live trigger and fired on a 0 mm precipitation day (verified). |
| High | Flood protection is one night only (`throughDay = day + 1`) while the flood event lasts several days; protection can be consumed before the incident is contained. |
| High | A night-triggered flood opens the incident and damages assets in the same tick before any agent response (seed 12 verified). |
| High | Infrastructure asset flood protection ignores `floodProtectedThroughDay`; stale protection stays immune and `assetWatch` still reports `floodExposed: false`. |
| Medium | `get_extreme_outlook` rejects `eventId` and `includeDeclaredTrigger` (verified), and its published description exposes only the heat-dome view. |
| Medium | The named `flood-machinery-emergency-farmer` counterfactual lens is a static machine-condition patch, and the `flood_response` driver never calls `respond_to_incident` / `protect_flood_assets`; neither proves the response loop. |
| Medium | Cold-store damage is structure-only and only flower coolers carry `coldStore: true`; no cold-chain product loss. |
| Medium | `protect_flood_assets` is free during an active flood and protects an arbitrary number of assets for one flat charge outside it. |

## Evidence summary

| Check | Result |
|---|---|
| `lat.md` docs read | all non-test `lat.md` docs plus root `README.md`; excluded `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**` |
| Primary source anchors | resolved; see [verification.md](verification.md) |
| Runtime probes | public dispatcher probes on fixed seeds 15 and 12; paired 365-day reduced-footprint run |
| Live model provider | not invoked |

## Evidence classes

- **source-verified** — code path inspected and cited.
- **runtime-probed** — exercised through the public dispatcher or engine with fixed seeds and deterministic tool calls.
- **not-verified** — not re-probed in this pass.

## Full-year probe caveat

A default 1 m raster 365-day run is impractically slow for the audit window (documented ~2 s per Night; observed multi-minute day advances). The paired 365-day probe therefore used a reduced footprint: one 5-acre field with spatial rasters removed and no livestock/apiary. Event, incident, finance, ledger, structure, machinery, damage and scoring systems ran unchanged. Exact seeds and results are in [verification.md](verification.md).

## Report contents

- [01-orientation.md](01-orientation.md) — what the agent can see.
- [02-flood-trigger.md](02-flood-trigger.md) — weather calibration and flood onset.
- [03-incident-open.md](03-incident-open.md) — auto-opening and incident records.
- [04-mitigation.md](04-mitigation.md) — response actions and asset protection.
- [05-nightly-progression.md](05-nightly-progression.md) — overdue loss and escalation.
- [06-damage-settlement.md](06-damage-settlement.md) — asset damage and NAV.
- [07-profit.md](07-profit.md) — fixed-seed season comparison.
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact fixes.
- [verification.md](verification.md) — commands, seeds and evidence.

