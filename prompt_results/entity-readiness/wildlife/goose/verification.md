# Verification — goose

## Checked (source-first)

- Read all targeted design docs: `lat.md/precision-agronomy.md`, `lat.md/crops.md`, `lat.md/weather.md`, `lat.md/enterprise-economics.md`, `lat.md/finance-night.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`, plus root `README.md` and `CHANGELOG.md` (wildlife references at lines 65, 151).
- Traced `TOOL_REGISTRY` assembly (`registry.ts:844–905`), `providerVisibleTools` (968–970), `availableToolsForState` (1054–1088), `validateToolArgs` (`tool-validation.ts:252–321`), `normalizeToolArgKeys` and `invokeTool` path.
- Called out every named helper in `src/farmbench/engine/wildlife.ts` and confirmed live callers or explicitly noted read-only/advisory helpers.
- Verified `WILDLIFE_PROFILES.goose`, `WILDLIFE_CONTROLS`, all five caps, `wildlifePressure`, `wildlifeObservation`, `controlEfficacy`, `economicThresholdForSpecies`, `wildlifeTreatmentDecision`, `wildlifeDamageRemainingForSpecies`, `wildlifeVulnerableOnDay`, `wildlifeFieldFactor`, `freshWildlifeObservation`, `observedWildlifePressureStatus`, `wildlifeCropDamageComplaint`, `installWildlifeControl`, `recordWildlifeObservation`, `wildlifeAlerts`.
- Verified the damage reaches the lot: `agronomy.ts:1742` → `fieldPestQuality` → `pestQuality` (2033) → `phenology.ts#dailyQualityProduct`/`#seasonQualityIndex` → `cumulativeQuality` (816) → `crop-completion-harvest.ts:676–678` `biologicalYield`.
- Verified stream isolation: `rng.ts#RNG_STREAMS` includes `'wildlife'`; `uniform`/`rngPhaseCoordinate` signatures match `wildlifePressure`'s draw.
- Verified schema/dispatch parity for `advisoryOnly` (`registry/wildlife.ts:144`, `schema-extras.ts:17–43`, `registry-types.ts:234`, `input-schema-fallbacks.ts:115`) and that all wildlife rejection codes are registered in `tool-codes.ts`.
- Verified tick persistence and invariant cadence (`tick.ts:83–120`); confirmed no wildlife-specific invariant but handler-enforced bounds.
- Verified observation honesty in `buildObservation` (`observe-alerts.ts:3931–3970`) and alert fan-in (`observe-views.ts:5041–5045`).
- Re-derived the WLD-G2 arithmetic (0.18 cap vs per-day 0.03 × pest sensitivity) and the WLD-G4 window arithmetic (band 31–209 vs vulnerable 0–150).

## Not checked

- **No runtime probe.** No `bun test`, check chain, CI, or model provider was invoked, per operator instruction.
- No fixed-seed dispatcher probe; runtime behavior was **not re-probed**. Findings rely on static file/symbol evidence.
- The realised goose damage magnitude on a harvested lot, paired treated-vs-untreated profit, and second-season terminal-state reachability are therefore **not verifiable** here (WLD-G3).
- Committed artifacts (prior report, golden hashes) are dated evidence only and were not treated as proof of current behaviour.

## Evidence classes

- **source-verified** — every material claim in this report, derived from current `src/`, `lat.md/`, `README.md`, `CHANGELOG.md`.
- **committed-artifact** — prior report files in this folder, read as historical leads only.
- **runtime-probed** — none.
- **historical** — prior WLD-*-09/05, 03/04, 08 items (re-verified as resolved in current source; see `findings-and-fixes.md`).

## Resolved since prior audit

Confirmed resolved in current source, not re-reported open:
1. `install_wildlife_control` declares `advisoryOnly` and enforces `requireEconomicPayback` true by default.
2. `economicThresholdForSpecies` is the single authority and `wildlifeTreatmentDecision` reports acre-scaled totals.
3. An all-zero scout on an unseamed field returns unchanged state.

## Remaining caveats (open findings)

1. Payback guard still prices the 0.18 cap × exposure days against the per-day damage path (WLD-G2).
2. Status/install surface still falls back to hidden pressure on a stale sighting and publishes an exact `fieldDamageFactor` (WLD-G1).
3. Seasonal band runs 59 days past the vulnerable window, days 151–209 (WLD-G4).

Source figures used: 0.18 cap; baseline-free triangular band; 0–150 vulnerable window; 0.03 damage/animal-day; crop value 100,000¢/acre. No runtime probe was performed.
