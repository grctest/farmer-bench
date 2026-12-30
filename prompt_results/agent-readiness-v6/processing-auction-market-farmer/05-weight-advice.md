# Stage 5 — Weight advice

**Stage verdict: Functional (advisory).** `manage_markets action=weight` is state-derived when a herd is supplied, publishes callable enabling args, cannot invent a price, and cannot bypass any gate.

## Surface and dispatch

- Tool: `manage_markets`, registered in `marketRhythmToolEntries` (`src/farmbench/tools/registry/market-rhythm.ts:47`), domain `markets`, phase `M/A/E`.
- Schema (`input-schema-fallbacks.json` → `tools.manage_markets`) admits `action`, `species`, `herdId`/`herd_id`, `weightKg`, `weight_kg`.
- Handler `case 'weight'` (`market-rhythm.ts:186+`).

## Trace

1. Species alias mapping `marketRhythmSpecies` (`market-rhythm.ts:22`): `cattle`/`feedlot`/`beef_cow_calf`/`dairy_cow` → `cattle`; `hog`/`swine`/`pig` → `hog`. Unknown species → `VALIDATION_ERROR` with the offending value. Evidence: **source-verified**.
2. With `herdId`: resolves persisted herd (`UNKNOWN_ID` if absent), derives the marketing class from `herd.speciesId`, rejects unsupported herd species (`VALIDATION_ERROR`, reason "supports cattle and hog herds only"), rejects a mismatched explicit `species`, and uses `herd.avgWeightKg` — **caller `weightKg` is not used when a herd is named**. Missing persisted weight → `VALIDATION_ERROR` (no silent 0 kg "wait"). Evidence: **source-verified**.
3. Without `herdId`: requires a positive finite `weightKg` (alias `weight_kg`), otherwise `VALIDATION_ERROR` with enabling tool `get_herd_status`; weights are marked `weightSource: 'caller-weight'`.
4. Assessment: `weightClassAdvice(weightKg, species)` (`market-rhythm.ts:337`): below `lightKg` → `light` / `wait`; below `targetKg` → `target` / `finish`; above `heavyKg` → `heavy` / `sell`; otherwise `target` / `sell`. Thresholds: cattle 450 / target `COHORT_MARKET_WEIGHT_KG.feedlot` (650) / 800; hog 90 / target `COHORT_MARKET_WEIGHT_KG.swine` (140) / 145. Evidence: **source-verified**.
5. On `sell`: publishes `recommendation` from `cullQuoteForHerd` (`headCount`, `limitPriceCentsPerHead`, `grossProceedsCents`, `proceedsBasis`) and `enablingTool: 'send_to_processing'`, with `enablingArgs: { herdId, headCount }` and `outlets` naming `send_to_processing`, `cull_livestock`, and `manage_livestock action:sell`; also publishes raw `saleSpeciesId` so the named tool receives a real species, not a marketing class. Evidence: **source-verified**.

## Advisory-only guarantees

- The `weight` action is read-only: it returns `state` unchanged and posts no ledger entry.
- It does not expose a settable price or bypass a gate; the `limitPriceCentsPerHead` is a read from the cull quote, not an input to settlement.
- `weightKg` from the caller is accepted only for the species-only advisory form (documented as `weightSource: 'caller-weight'`).
- Weight advice is strictly advisory; settlement runs its own state-derived grade/weight logic.

## Stage gates

- Exposed: yes.
- Reachable: yes (any phase `M/A/E`).
- Executed: yes (read-only).
- Effective: advisory; supports real timing decisions (wait vs finish vs sell) and names the next callable tool.
- Observable: yes.
