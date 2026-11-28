# Flood-machinery emergency farmer — agentic readiness audit (v2, re-run)

## Verdict

**Incident open, response costs, nightly loss posting and asset damage are live; four gaps remain, and the profit lens is still a 1-day proxy.** A triggered flood auto-opens a deduped incident with an enabling tool, responses post real costs and state flags, unmitigated incidents post a loss, and flood exposure damages machines/structures with canonical resale writes. Still broken: `coldStore` is a declared-and-stamped-but-never-read seam; nightly incident loss is one-shot despite `lossPerDayCents`; protection is cleared after one exposure night (partial mitigation this pass: a `floodProtectedThroughDay` stamp and `lastFloodDamageEventId` dedupe were added but the damage path ignores the through-day and still damages a once-protected asset on the next night); playbook mitigation is blanket and `pump` has no effect.

Evidence labels: **source-verified**, **runtime-probed**, **committed-artifact** (committed catalog/config values). No live provider; nothing outside this folder modified.

## Lens

Floodwater threatening equipment and cold stores only: does weather auto-trigger real damage or only notices? Out of scope: crop yields, herd health, marketing except where a flood decision changes them.

## Key design docs (read first)

`lat.md/weather.md`, `lat.md/environmental-systems.md`, `lat.md/compliance-trade.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, root `README.md`.

## Key source symbols (source-verified)

- `emergency-response.ts#INCIDENT_PLAYBOOKS` (flood `lossPerDayCents: 22_000` at `:42`), `#openIncident` (`:265-315`), `#respondToIncident` (`:318-409`, duplicate-action rejection `:336-338`), `#advanceIncidentsNight` (`:412-467`, early return `:425`, one-shot `:450-455`), `#applyPlaybookAssetEffect` (`:171-206`, blanket flags `:176-195`), `coldStore` stamp (`:196-205`).
- `infrastructure-assets.ts#applyFloodAssetExposure` (`:1142-1244`), clears protection flags after one night (`:1157-1170,1186-1200`), dedupe by `lastFloodDamageEventId` (`:1171,1201`), stamps `floodProtectedThroughDay` (`:1091,1102,1113`) but never reads it in the damage path.
- `events.ts#applyFloodAssetExposure` call gated on active flood + open incident (`:636-656`).
- `events-breadth.ts#EVENT_MAGNITUDES.flood` (`:26`); `calibrated-weather.ts#CALIBRATED_EXTREMES` major_flood (`:296-304`).
- `observe.ts` incident/flood views (`:2032-2044`).
- `runner/lifecycle-drivers-environmental.ts#machineLens` (`:457-471`), id (`:954-960`); `scenario-library.ts:791` (`days = 1`).

## Stage documents

1. [Orientation](stage-1-orientation.md) · 2. [Flood trigger](stage-2-flood-trigger.md) · 3. [Incident open](stage-3-incident-open.md) · 4. [Mitigation](stage-4-mitigation.md) · 5. [Nightly progression](stage-5-nightly-progression.md) · 6. [Damage settlement](stage-6-damage-settlement.md) · 7. [Profit](stage-7-profit.md)

## What works (source-verified)

- Trigger calibration: major_flood 10–15 y (`calibrated-weather.ts:296-304`), catalog flood 0.08, `EVENT_MAGNITUDES.flood` 0.65–1.25.
- Auto incident open on triggered flood with dedupe and enabling tool; real response costs and state flags.
- Nightly loss posting through the shared Night pass; asset damage with canonical resale writes and NAV haircut.
- Observation publishes incidents, flood-protected counts and structure cause/damage.

## What is broken / missing for an AI agent

1. **High** — profit lens is a 1-day machine-condition proxy (`lifecycle-drivers-environmental.ts:954-960`; `scenario-library.ts:791`).
2. **High** — `coldStore` is a dead seam (declared/stamped, never read).
3. **Medium-High** — nightly incident loss is one-shot despite `lossPerDayCents`.
4. **Medium-High** — flood protection lasts one night and the damage path ignores `floodProtectedThroughDay`; multi-day floods damage once-protected assets.
5. **Medium** — playbook mitigation is blanket; `pump` has no modeled effect.

## Previously-reported items that no longer reproduce / are partially mitigated

- No prior finding is fully fixed. **Partial mitigation:** `lastFloodDamageEventId` dedupe and a `floodProtectedThroughDay` stamp are new since the prior audit, but the core one-night-protection finding still reproduces (see F-04 note in findings-and-fixes.md).

Full ranking and exact fixes: [findings-and-fixes.md](findings-and-fixes.md).
