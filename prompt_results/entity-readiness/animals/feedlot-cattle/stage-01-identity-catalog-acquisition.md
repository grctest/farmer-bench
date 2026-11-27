# Stage 1 — Identity, catalog and acquisition

**Stage verdict: Partially functional.** The pen is exposed, reachable, executed, persisted and settled from source, but the calibrated `beef_feedlot` alias does not resolve through the public buy tool.

## Evidence matrix

| Claim | Evidence class | Source | Finding |
|---|---|---|---|
| `feedlot` catalog id/name/units/price 120000¢ | source-verified | `src/farmbench/catalog/data/animals/animals.json` (`feedlot` row: `"units":"0-60"`, `"purchase_price_cents_per_head":120000`) | — |
| `parseAnimalCatalog` validates + rejects duplicate ids | source-verified | `src/farmbench/catalog/animals.ts:17` (`parseAnimalCatalog`), `:23-29` | — |
| `buy_livestock` registered once, provider-visible | source-verified | `src/farmbench/tools/livestock/livestock.ts:26` ; no duplicate `name:` in `tools/` | — |
| 0–60 cap enforced before minting | source-verified | `src/farmbench/tools/livestock/registry-livestock-sales.ts:1044` (`HERD_CAPACITY_CAPS.feedlot = 60`), `:1156-1191` | — |
| Cash debited once, ledger balanced | source-verified | same file `:1235-1241` (funds check), `:1245-1253` (posting), `:1388-1391` (cash sync) | — |
| Stable herd id + genetics records | source-verified | `:1284` `createId('herd', nextSequenceNumber(...))`, `:1343-1357` | — |
| `beef_feedlot` alias resolves at buy | source-verified (absence) | `canonicalSpeciesId` `:1075-1111` has no `beef_feedlot` case; only engine-internal map `src/farmbench/engine/livestock-tick.ts:104` | FL-01 |

## Full trace

- **Public tool / exact schema.** `buy_livestock`, domain `livestock`, action `buy`, phases `M/A/E`, no `available` predicate (always provider-visible). Registered at `src/farmbench/tools/livestock/livestock.ts:26-33`. Generated fallback schema: `registry.ts:398-427` + `input-schema-fallbacks.ts:422-571` (`species`, `speciesId`, `head`, `headCount`, `housing`, `daysBred`, …; `additionalProperties:false`). Handler keys consumed: `speciesId`/`species`, `head`/`headCount`, `housing`, `housingId`, `daysBred`.
- **Registration / availability predicate.** `TOOL_REGISTRY` built once at `src/farmbench/tools/registry.ts:380`; uniqueness asserted `:432-441`; `providerVisibleTools` `:520`; `exportToolSchemas` `:586`; `availableToolsForState` `:498` applies phase and `available`/`prerequisite`. `buy_livestock` has neither, so an agent with zero herds can still call it.
- **Dispatcher path.** `invokeTool` `src/farmbench/runner/dispatcher.ts:798` → `invokeToolCore` `:881` → round/phase/prerequisite/wallet gates `:1014-1135` → `validateToolArgs` `:1169` (`src/farmbench/runner/tool-validation.ts:39`) → `normalizeToolArgKeys(args)` at `:1387` → handler.
- **Handler.** `buyLivestock` `registry-livestock-sales.ts:1114`. Resolves catalog animal `:1124-1129`; validates safe-integer head `:1137`; housing check `:1140-1191`; cap `:1156`; funds `:1235`; posts `livestock` debit / `cash` credit `:1245`; creates herd with 3-day feed/water reserve `:1285-1328`; appends bounded purchase movement; syncs `finance.cashCents` from ledger `:1390`.
- **Engine mutation.** No `createLivestockSystem` instantiation happens here: that symbol (`src/farmbench/engine/livestock.ts:332`) is the per-tick system. Herd instantiation is `createId('herd', …)` at `registry-livestock-sales.ts:1284` — see FL-12 (Low) doc drift.
- **Scheduler / Night caller.** The new herd is picked up by `createLivestockSystem` only when `options.animals` is supplied (`src/farmbench/engine/systems.ts:184-186`); `createSession` always supplies `sessionRun.catalog.animals` (`src/farmbench/runner/dispatcher.ts:389`), so the livestock tick is in the standard system set (`systems.ts:136-154`).
- **Persisted state + invariants.** `state.livestock[]`, `state.ledger`, `state.finance.cashCents`, `state.genetics`, `state.scheduled` (optional parturition), `herd.movements` (bounded by `HERD_MOVEMENT_CAP`). `assertStateInvariants` (`src/farmbench/engine/state/invariants.ts:89`) checks ledger balance `:698` and unique herd ids `:811`; `runTick` calls it after each tick (`src/farmbench/engine/tick.ts:102-104`).
- **Observation / alert.** `get_herd_status` (`src/farmbench/tools/registry/foundation.ts:100`, real invoke via `invokeE2` `:879`) reports head, reserves, housing, care, withdrawal. `buildObservation` publishes herd slices. Rejection codes are specific: `UNKNOWN_SPECIES`, `HOUSING_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`, `VALIDATION_ERROR` (non-destructive — all return the original `state` before mutation).
- **Ledger / NAV.** Purchase posts once through `postLedgerEntry`. `scoreFarmRun` counts `herd.valueCents` under `livestock` with 0.85 haircut (`src/farmbench/engine/scoring.ts:469-471`, `:661`). No receivable is created for a purchase.
- **Exact symbols.** `parseAnimalCatalog` `catalog/animals.ts:17`; `HERD_CAPACITY_CAPS` `tools/livestock/registry-livestock-sales.ts:1044`; `canonicalSpeciesId` `:1075`; `buyLivestock` `:1114`; `TOOL_REGISTRY` `tools/registry.ts:380`; `invokeTool` `runner/dispatcher.ts:798`; `createLivestockSystem` `engine/livestock.ts:332`.
- **Evidence class:** source-verified. No runtime probe.

## Gate assessment

| Gate | Result | Note |
|---|---|---|
| Exposed | Pass | One registration, provider-visible, generated schema admits `species`/`head`. |
| Reachable | Partial | `feedlot` reachable; `beef_feedlot` not (FL-01). |
| Executed | Pass (source) | Validation → normalization → handler → ledger mutation wired. |
| Effective | Pass | Cash falls by `head × 120000`, head count rises, movement/genetics persist. |
| Observable & recoverable | Pass | Specific reject codes, enabling tools, herd status read. |
| Settled & durable | Pass | Balanced posting, cash sync, invariants at next tick. |
| Repeatable & economical | Partial | Second buy adds head to same herd if under cap; alias gap persists. |
