# Step 1 — Anchor inventory

Evidence: **[SRC]** + **[ART]**.

| Anchor | Producer | Current value / status |
|---|---|---|
| `VERSION` | `src/farmbench/version.ts:4` | `'0.1.0'` [ART] |
| `ENGINE_VERSION` | `version.ts:6` | `'0.1.0'`; consumed only by `season/attempt.ts:349-350` [SRC] |
| `SCHEMA_VERSION` | `version.ts:8` | `1`; gates `persistence/run-store.ts#openRunStore` [SRC] |
| Exported tool schemas | `tools/registry.ts#exportToolSchemas` | closed; `tool-schema-parity` 4/4 [RT] |
| Manifest | `scripts/generate-api-manifest.ts#manifest` from `index.ts` | 1,008 committed [ART] vs 1,011 live [RT] |
| Provenance | `runner/results.ts#buildResultProvenance:549` | recomputed + verified by `#verifySealedRunResultRecord` [SRC] |
| Drift detector | `validity/bundles.ts#detectAdapterDrift:85` | tests only, no production caller [SRC] |

`api:check` fails while `api:barrels`/`release-check` pass, so source-to-manifest drift is currently real. [RT]
