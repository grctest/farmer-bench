# Published-contract drift — re-run audit (current source)

Re-run verdict: **PARTIAL / OPEN — 4 current findings, 1 previously reported item fixed.** The reciprocal barrel gate now exists, but the adapter-drift detector is still unwired, the version/replay-hash claim is still wrong, and the manifest/golden/reference artifacts have drifted from source.

## Evidence legend
Evidence labels used throughout this folder:
- **[SRC]** source-verified — direct read of current `src/`, `scripts/`, `tests/`, `lat.md/`, or root docs.
- **[RT]** runtime-probed — read-only `bun`/`lat`/test command executed against the current tree.
- **[ART]** committed-artifact — value read from a checked-in file such as `api-manifest.json`, `tests/golden/*.json`, or a schema baseline.
No repository file was modified; every fix below is a prose proposal only.


## Previously reported, now resolved
| Prior finding | Current status | Evidence |
|---|---|---|
| F3 (Medium): ops-surface deletion could bypass both manifest and barrel gates | **RESOLVED** — `scripts/check-api-barrels.ts:44,65-70` now adds the reverse `opsMissing` check; `api:barrels` passes | [SRC] + [RT] |

## Current findings
1. **High** — `validity/bundles.ts#detectAdapterDrift:85` has no production caller; `runner/results.ts#buildLeaderboard:966+` groups only by `[provider, modelKey]`. [SRC]
2. **Medium** — `lat.md/public-api.md:31` and `version.ts:6` claim `ENGINE_VERSION` changes replay hashes; it only feeds provenance (`season/attempt.ts:349-350`). [SRC]
3. **Medium** — `api:check` fails: committed manifest pins 1,008 [ART] vs 1,011 live root exports [RT]. [RT] + [ART]
4. **Low** — `lat.md/code-quality-improvements.md:41` still pins 1,008; `reference:check` and golden `catalogHash` drift are additional committed-artifact drifts. [SRC] + [RT] + [ART]

## Confirmed accurate (no fix)
Generator is deterministic in shape; `api:barrels`, `release-check`, and `lat check` pass. [RT]

## Document index
`step-1-anchor-inventory.md`, `step-2-generated-determinism.md`, `step-3-version-parity.md`, `step-4-adapter-drift.md`, `step-5-validation.md`, `findings-and-fixes.md`.
