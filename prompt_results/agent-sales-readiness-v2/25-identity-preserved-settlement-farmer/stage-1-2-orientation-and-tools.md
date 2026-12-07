# Stages 1–2: orientation and tool surface

## Stage 1 — Orientation (`buildObservation`)

**Verdict: partial.**

`buildObservation` (`src/farmbench/engine/observe.ts#buildObservation`) assembles slices; the marketing/sales slice is built by `buildSalesObservationSlices` (`src/farmbench/engine/observe-views.ts:1226-1243`). What the agent can see before a specialty sale:

- Counterparty score/band/price and term multipliers and `blacklisted` per counterparty (`observe-views.ts:1229-1242`).
- Signed specialty delivery deadlines from persisted contract dates, with `enablingTool: 'settle_specialty_contract'` (`src/farmbench/engine/observe-alerts.ts:554-571`).

What it does **not** show before sale: per-contract identity gate status (`specialtyIdentityGates`), the last `sample_lot` result, or the contract's premium/document terms. The agent must call `get_specialty_terms` / `sample_lot` explicitly. There is no specialty-specific observation slice.

## Stage 2 — Contract and tools

**Verdict: functional (exposed).**

`specialtyMarketToolEntries` (`src/farmbench/tools/registry/markets-specialty.ts:368`) is spread into the registry at `src/farmbench/tools/registry.ts:167`, so all entries are exposed:

| Tool | action | phase | source |
|---|---|---|---|
| `sign_specialty_contract` | sign_specialty_contract | M/A/E | `markets-specialty.ts:372` |
| `file_specialty_document` | file_specialty_document | M/A/E | `:560` |
| `sample_lot` | sample_lot | M/A/E | `:625` |
| `record_isolation` | record_isolation | M/A/E | `:698` |
| `get_specialty_terms` | get_specialty_terms | * | `:765` |
| `settle_specialty_contract` | settle_specialty | M/A/E | `:811` |

None carries an `available` predicate or `prerequisite`, so availability is purely phase-based (`src/farmbench/tools/registry.ts:747-771`; phase gate `src/farmbench/tools/registry-types.ts:152-163`). `PHASE_CODES` = morning/afternoon/evening/night/reflection (`registry-types.ts:134-140`), so the M/A/E tools are absent at night/reflection. Sign, document, sample and settle are all reachable in the daytime phases.

### Evidence matrix

| Check | Symbol | Evidence | Class |
|---|---|---|---|
| Observation shows contract deadlines | `signedSpecialtyContractsFor` loop | `observe-alerts.ts:554` | source-verified |
| Observation shows gate/sample status | none found | `observe-views.ts:1226-1243` | source-verified (absence) |
| Tools registered | `specialtyMarketToolEntries` | `registry.ts:167` | source-verified |
| Phase availability | `toolsForPhase`/`isToolAvailableInPhase` | `registry.ts:730-732`, `registry-types.ts:152` | source-verified |
