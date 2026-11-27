# Step 1 — Inventory entry points

Every place external data enters the system, grouped by the four trust boundaries
named in `lat.md/error-model.md#Validation boundaries` (lines 27-31). All
citations are to current source.

## 1.1 Catalog loads

The single assembly seam is `src/farmbench/catalog/loader.ts#loadCatalogBundle`
(`:167-283`), which calls 31 domain loaders in `Promise.all` (`:181-245`) and
then `buildCatalogBundle` (`:246-278`, `:286-334`). `buildCatalogBundle` runs
`validateCrossReferences` (`:374-392`) and attaches a content hash
(`hashCatalogBundle`, `:337-371`).

Per-domain JSON entry points (all under `src/farmbench/catalog/`):

| Domain | File:line | Read primitive |
|---|---|---|
| calendar | `calendar.ts:60-65` | `readCatalogJson` |
| crops (one file per crop) | `crops.ts:23` | raw `Bun.file(...).json()` |
| products manifest / per-file / category | `products.ts:213-215, 248, 267-269` | `readCatalogJson` |
| grain handling | `grain-handling.ts:85-90` | `readCatalogJson` |
| negotiation | `negotiation.ts:15` | `readCatalogJson` |
| land auctions | `land-auctions.ts:15` | `readCatalogJson` |
| supply shocks | `supply-shocks.ts:15` | `readCatalogJson` |
| human baselines | `human-baselines.ts:17` | `readCatalogJson` |
| animals, apiary, apiary genetics, climate, community, competitors, chains, documents, ecosystem markets, equipment, events, finance, genetics, labour, management zones, markets, options, parcels, realism grids, run modes, sensors, varieties, water | `animals.ts:12`, `apiary.ts:11`, `climate.ts:11`, `community.ts:11`, `competitors.ts:11`, `chains.ts:55`, `documents.ts:10`, `ecosystem-markets.ts:20`, `equipment.ts`, `events.ts:11`, `finance.ts:11`, `genetics.ts:11`, `labour.ts:11`, `management-zones.ts:20`, `markets.ts`, `options.ts:11`, `parcels.ts`, `realism.ts:21`, `run-modes.ts:11`, `sensors.ts:11`, `varieties.ts:17`, `water.ts:12` | raw `Bun.file(...).json()` |

Approximately 20 loaders still read JSON through the raw Bun primitive rather
than `readCatalogJson` (`catalog/validate.ts:52-61`), which is a typed boundary
wrapper. See finding F-01.

## 1.2 Tool arguments

Provider/operator tool calls converge on
`src/farmbench/runner/dispatcher.ts#invokeTool` (`:798-820`) →
`invokeToolInternal` (`:823-869`) → `invokeToolCore` (`:881-1528`). The batch
entry is `invokeBatch` (`:1557-1648`).

Validation gates in `invokeToolCore`:

| Gate | Source | Result code |
|---|---|---|
| call id length | `dispatcher.ts:830-837` | VALIDATION_ERROR |
| JSON-serializability / arg bytes ≤ `MAX_ARGS_BYTES` | `dispatcher.ts:905-934`, `limits.ts:9-10` | VALIDATION_ERROR / PAYLOAD_TOO_LARGE |
| unknown tool | `dispatcher.ts:936-964` | UNKNOWN_TOOL / LIMIT_REACHED |
| external-labor policy / dry-run support / undefined values | `dispatcher.ts:966-1012` | EXTERNAL_LABOR_DISABLED / VALIDATION_ERROR |
| phase, prerequisite, bankruptcy, availability, failure lock | `dispatcher.ts:1014-1152` | PHASE_NOT_ALLOWED / TOOL_NOT_AVAILABLE / BANKRUPT / LIMIT_REACHED |
| shape + declared schema | `dispatcher.ts:1154-1179`, `tool-validation.ts:39-71, 74-77` | VALIDATION_ERROR |
| handler invoke + result-code check | `dispatcher.ts:1384-1421` | classified code / HARNESS_ERROR |

Schema selection: `runner/tool-validation.ts#validateToolArgs:54` prefers
`tool.validationInputSchema ?? tool.inputSchema`;
`tools/registry.ts#TOOL_REGISTRY:377-426` assigns both. Alias normalization
happens *after* validation at the handler call (`dispatcher.ts:1387`,
`tools/registry-types.ts#normalizeToolArgKeys:274-315`).

## 1.3 Provider payloads

- Adapters: `providers/openrouter.ts#invoke` (`normalizeToolCalls` at
  `:267-288`, `parseArguments` at `:290-298`) and
  `providers/ollama.ts#invoke` (`:221-251`). Both trust the wire response shape
  and coerce with `asRecord`.
- Session handoff: `providers/session.ts` assigns adapter fields at
  `:678-684` (`text`, `usage`, `finishReason`, `model`, `promptFingerprint`,
  `toolCalls`), parses text fallback calls with
  `providers/prompt.ts#parseToolCallsFromText:682-729`, chooses native vs text
  at `:799-817`, canonicalizes perturbations at `:828-833`, and hands *all*
  calls to `invokeBatch` at `:841-845`.
- Native calls with no usable `name` are skipped in both adapters
  (`openrouter.ts:282`, `ollama.ts:236`); malformed JSON `arguments` strings are
  returned raw (`openrouter.ts:291-297`, `ollama.ts:244-250`) and only rejected
  later by `hasValidArgShape` (`dispatcher.ts:1156-1168`). See finding F-02.

## 1.4 Persisted reads

| Artifact | Entry point | Validation |
|---|---|---|
| State snapshot | `persistence/snapshot-storage.ts#parseSnapshotRow:328-350` (via `run-store.ts:916-968`) | `decodeJsonArtifact` → `parsePersistedState` → hash → `assertStateInvariants` |
| `parsePersistedState` direct callers | `persistence/run-store.ts:916-922, 945-948, 967-972` (migration backfills), `persistence/snapshot-storage.ts:332-334` | shape only in this function |
| Score | `persistence/run-store.ts#readRunScore:463-477` → `persisted-json.ts#parsePersistedScore:141-176` | shape, safe-integer, reconciliation, non-empty outcome |
| Outcome enum | `persisted-json.ts#parsePersistedOutcome:193-207` | closed enum (callers must opt in) |
| Transcript tool calls | `run-store.ts:523-549` → `persisted-json.ts#parsePersistedToolCalls:179-190` | string-array check only |
| Ledger/event rows | `snapshot-storage.ts#parseHashedRow:232-264` | decode + row hash |
| Grid snapshots | `grid-snapshots.ts#readLatestGridSnapshots:96-108` | decode + hash, then unchecked `as GridDeltaSnapshotRecord` |
| Run manifest | `persistence/run-manifest.ts#verifyRunManifest:76-119` | `decodeJsonArtifact` + `isRunManifest` |
| Season manifest | `season/manifests.ts#readSeasonManifest:235-335` | `decodeJsonArtifact` + `isSeasonManifestBundle`, raw TypeError on failure |
| Archive bundle | `persistence/archive.ts#verifyRunBundle:303-326`, `#importRunBundle:328-376` | `decodeJsonArtifact` + `isRunArchive` + hashes, generic `Error` on failure |

## 1.5 Cross-boundary note

The same typed error vocabulary is intended to cover all four boundaries:
`FarmBenchValidationError` / `ToolInputError` (`core/errors.ts:137-157`),
`PersistedDataError` (`persisted-json.ts:15-32`), and tool result codes
(`tools/tool-codes.ts:31-92`). The inventory above shows where that intent is
not yet uniformly realized.
