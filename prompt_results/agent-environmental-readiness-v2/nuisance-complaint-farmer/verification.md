# Verification — nuisance complaints

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime **not re-probed**. No source, test, catalog, config or `lat.md` file was modified.

## What was verified (source-verified)

- Six-kind taxonomy (`drift, odour, runoff, noise, trespass, crop_damage`) is live and validated at the tool boundary.
- Complaints mutate persisted standing and increment the complaint count.
- Standing drives `communityStandingMultiplier` (0.95–1.05) and `communityTermsMultiplier` (±0.05), read by neighbour-gated tools.
- Night applies event, causal, wildlife and security complaints (`lifecycle-night.ts:24`).
- Proximity is causal for drift and plausible for wildlife.

## What was not verified

- No runtime probe, so no stage is `runtime-probed`.
- The season-level economic magnitude of standing changes.
- Whether a player can reach a meaningfully higher NAV by good neighbourship in one year.

## Queries used

- `COMMUNITY_COMPLAINT_KINDS|recordNeighbourComplaint|adjustNeighbourStanding|communityStandingMultiplier|nearestSensitiveNeighbour|applyCommunityComplaintEvents|communityTermsMultiplier|driftComplaintRisk` over `src/farmbench`
- `wildlifeAlerts|regulatorStandingView` over `src/farmbench`
- `name: '` in `tools/registry/community.ts`

## Evidence summary

| Claim | Class |
|---|---|
| Six kinds represented | source-verified |
| Complaints dock standing | source-verified |
| Standing feeds prices/terms | source-verified |
| Night event application | source-verified |
| Profitable year effect | not re-probed |

## Stale references

All prompt-named symbols resolved in current `src/`. New symbols from the prompt notes (`DRIFT_KIND_MAX_DISTANCE_KM`, `WATER_SETBACK_*`, `regulatorStandingView`) are present; `regulatorStandingView` is at `src/farmbench/engine/reputation.ts:461`.
