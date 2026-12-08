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

## Enhancement pass

- **Re-verified (source-verified):** the six-kind taxonomy (`community.ts:122-129`); standing
  deltas and complaint counting (`:192-199`, `:625-642`); the multipliers and their range
  (`:142-153`); neighbour-gated callers (`tools/registry/community.ts:178-179,439,1009`;
  `tools/work-order-planning.ts:546`); event/wildlife/security/causal Night application
  (`:1268-1315`, `:1317-1363`, `:1370-1468`; `finance/lifecycle-night.ts:24`); the 7-day dedups
  (`:1281-1287`, `:1330-1335`, `:1431-1436`); event targeting (`:1399-1402`); and
  `regulatorStandingView` (`reputation.ts:461`).
- **Could not be re-verified:** the season-level economic magnitude of standing, or whether good
  neighbourship raises NAV in one year (runtime not re-probed).
- **Queries used:** grep
  `COMMUNITY_COMPLAINT_KINDS|communityStandingMultiplier|communityTermsMultiplier|recordNeighbourComplaint|adjustNeighbourStanding|nearestSensitiveNeighbour|applyCommunityComplaintEvents`
  over `src/farmbench`; grep `communityStandingMultiplier|communityTermsMultiplier` over
  `src/farmbench`; grep `regulatorStandingView|applyCommunityComplaintEvents` over
  `src/farmbench`; reads of the cited files.
- **Evidence-class summary:** all material claims source-verified; nothing added as
  runtime-probed, committed-artifact or historical. Dispositions: confirmed 2, corrected 1
  (FB54-L1 scope), invalidated 0, new 0.
