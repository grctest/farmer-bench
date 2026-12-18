# Stage 2 — Claim inventory

From a `--seed 1` run, are registry calibration claims actually collected?

**No.** A season run produces no calibration claims at all. Claims are collected from
catalog and source-register files on disk, independent of seed, state or season.

## The live collection chain

`scripts/calibration-report.ts#buildCalibrationRelease` (line 1260) is the only
non-test caller of both collectors:

```
scripts/calibration-report.ts#runCalibrationReport (1382)
  → #buildCalibrationRelease (1386)
    → #collectCalibrationClaims(root = 'src/farmbench/catalog/data')  (1286)
    → #collectSourceRegisterClaims()                                  (1287)
    → engine/calibration-registry.ts#buildCalibrationReport(claims)   (1289)
```

`collectCalibrationClaims` (scripts/calibration-report.ts:312) walks every `*.json`
under the given root (the catalog data directory, `ROOT` at line 103) and emits one
claim per object that has a `provenance` key (lines 325-384). A static count finds 263
`"provenance"` occurrences under `src/farmbench/catalog/data`. `collectSourceRegisterClaims`
(line 396) maps the 95 `SOURCE_REGISTER` rows (documented count in
`lat.md/catalog-domains.md`).

Nothing in that chain accepts a `FarmState`, an attempt, a seed or a season id. The
season evidence command collects a different set:

```
season/cli.ts#runSeasonEvidenceCli (434)
  → season/reports.ts#collectSeasonEvidence (504)
    → #checkSeasonAttemptArchives + collectExploitSuiteEvidence + collectDominanceEvidence
```

The doc comment at `season/reports.ts:501-502` states it outright: "Calibration runs
feed V8 separately via `calibration:report --evidence-out`."

## The catalog provenance ceiling

`src/farmbench/catalog/schemas.ts#ProvenanceSchema` (lines 17-23) is exactly:

```
{ source, confidence } with additionalProperties: false
```

Every catalog JSON file is validated against schemas built from that object
(`lat.md/catalog-domains.md#Schema and validation`). Therefore a catalog provenance
block can never carry `edition`, `url`, `applicableRange`, `testId`, `band`,
`measuredDeviationPct`, `reviewer`, `evidenceKind` or `datasetId` — and a static
search of `src/farmbench/catalog/data` finds **zero** occurrences of each.

Consequences:

- `CalibrationClaim.band` and `CalibrationClaim.measuredDeviationPct`
  (engine/calibration-registry.ts:16-37) are never populated by the live collectors,
  so the `out-of-band` branch of `claimBlockers` (lines 142-153) is unreachable.
- `parseBand` (scripts/calibration-report.ts:293) is dead in the live path; only a
  synthetic test claim (`tests/unit/engine/land-auctions-rent-renegotiation.test.ts:353-364`)
  ever exercises it.
- `CalibrationReport.metadataGaps` (engine/calibration-registry.ts:185-203) is
  always maximal for the five fields and cannot change any decision.

## A small fail-open in the collector

`collectCalibrationClaims` defaults a missing provenance source to the literal
`'unknown'` (line 333). `claimBlockers` only blocks an *empty* source (line 122) or the
literal `'estimate'` (line 128), and `calibrationClaimComplete` (line 103) treats
`'unknown'` as complete. A provenance object with no `source` therefore passes the
registry gate as a verified-looking claim. The validated catalog cannot produce that
shape (source is required), but `collectCalibrationClaims(root)` is exported and will
accept arbitrary JSON from any root.

## Findings

- **H-2 (High)** Claims are never validated against the band report's verdict:
  `CalibrationClaim.band`/`measuredDeviationPct` are unreachable from live data and
  the two `CalibrationBand` types are incompatible.
- **M-4 (Medium)** The claim metadata reader is dead under the catalog schema, and
  `metadataGaps` is advisory-only.
- **L-3 (Low)** A missing provenance source becomes `'unknown'` instead of a
  `missing-source` blocker.

## What works

- A claim with missing/duplicate identity, an `estimate` source or low confidence is
  blocked (`claimBlockers`, lines 113-155).
- Confidence defaults to `low` for any unrecognised value (line 329-332), so a
  malformed confidence fails closed.
- Source-register claims carry edition/url/test metadata where the register has it,
  and low-confidence rows block the gate.

## Probe substitute (live-caller chain)

```
scripts/release.ts#RELEASE_COMMANDS['calibration-report']
  → package.json "calibration:report"
  → scripts/calibration-report.ts#runCalibrationReport
  → #buildCalibrationRelease
  → #collectCalibrationClaims('src/farmbench/catalog/data') + #collectSourceRegisterClaims()
```

No edge from `season/cli.ts#runSeasonCli`, `season/attempt.ts#executeAttempt` or
`runner/dispatcher.ts#invokeTool` reaches either collector.
