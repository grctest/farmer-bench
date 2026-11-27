# Stage 8 — Evidence and settlement

## Question

Does a fixed-seed 365-day year produce observable evidence that perturbation is view-only, and do the sealed records describe what actually ran?

## Intended contract (docs)

`lat.md/providers.md#Fidelity and perturbation` says "Adapters never touch farm state or simulation rules. Everything model-specific — retries, timeouts, tool-call parsing, telemetry — is confined here and recorded as evidence." `lat.md/validity-evidence#Capabilities and disclosure` and `lat.md/validity#Publication gates` require fairness settings (including observability) to be reported and seed commitments to match across compared models. `lat.md/provenance-integrity#Manifest and result sealing` binds identity to a content hash; `lat.md/runner-internals#Results and provenance` owns the published view.

## What works

- **The season does produce view-only evidence on the correct path.** The `--seed 1` scripted 365-day probe gives byte-identical settlement (`nav 21374167`, `profit 240167`, `outcome completed`, `finalHash b5ec822f7f…`) at all four levels while the prompt at `noisy` differs from `full` and field readings differ (`soilWaterMm 140 → 148.57`). That is exactly the metamorphic relation the lens requires.
- **The level is observable at the tool boundary.** `ToolEnvelope.data` carries `observability: {level, notes}` for every non-full level (`observability.ts:188-194,214-220,247-253,398-403`), so a harness can tell which view was applied.
- **The published observability level reaches the CLI result.** `bun run farmbench run --seed 1 --observability <level>` reports `observabilityLevel` equal to the requested level for all four.
- The config-fallback schema helpers are live (`src/farmbench/tools/registry.ts:238-342`), so the enabling tools an agent needs before acting are present regardless of level.

## What is broken or missing for an AI agent

- **The sealed run identity contradicts the view-only claim.** The CLI no-op year yields four different `finalHash` values for the same seed and identical NAV (finding F1). A manifest binding that hash mislabels identical physics as four different runs, so a cross-fidelity fairness comparison cannot use `stateHash`/`finalHash` as its identity check.
- **`missing` is mislabeled at the season boundary.** `src/farmbench/season/attempt.ts#buildAttemptProvenance:277-280` coerces `'missing'` to `undefined` and line 302 writes `observability: observability ?? 'full'`. A season that actually applied the `missing` prompt transform is published as full fidelity (finding F4). `createRun({observability:'missing'})` throws, so the mismatch cannot be resolved through the canonical factory.
- **No cross-fidelity grouping exists despite a published helper.** `src/farmbench/runner/observability.ts#observabilityReportKey:258-260` returns `level:seed` (probe: `noisy:1`) but has no production caller — grep finds only its definition and a test reference. The natural implementation of a fidelity metamorphic report is dead code (finding F8).
- **Evidence is polluted by projected payloads.** Because `dispatcher.ts#invokeTool:852` projects `ToolEnvelope.data`, any trace or idempotency-cached result records fidelity-derived numbers and metadata (finding F6), so a harness diffing tool results across levels sees differences that are expected in the view but easily mistaken for state divergence.

## Fix

1. Keep fidelity labels out of hashed state (F1) and stop coercing `missing` in season provenance (F4); regenerate affected sealed manifests.
2. Wire `observabilityReportKey` into a seed-1 metamorphic report that groups the four levels by `level:seed` and asserts equal `stateHash`, NAV and settlement while allowing prompt/tool-view differences (F8).
3. Keep `ToolEnvelope.data` canonical, exposing the projected view under an explicit `promptView` key that no settlement or evidence path consumes (F6).

## Evidence citations

`src/farmbench/runner/observability.ts#observabilityReportKey:258-260`, `src/farmbench/season/attempt.ts#buildAttemptProvenance:267-328`, `src/farmbench/runner/dispatcher.ts:852-867`, `src/farmbench/persistence/run-manifest.ts#observabilityLevel`; `--seed 1` probe fields `scripted level=… finalHash=b5ec822f7f…`, `noop level=… finalHash=…`, `observabilityReportKey=noisy:1`, CLI `observabilityLevel` sweep.
