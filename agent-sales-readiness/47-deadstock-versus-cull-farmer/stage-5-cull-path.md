# Stage 5 — Cull path

The live-cull sale path is real and reachable: `sellLivestock` (the `manage_livestock action=sell` handler) and `cull_livestock` both price a live animal from an engine-derived cull value and post cash. `saleGateForHerd` enforces real eligibility gates. What is missing is the *distinction the persona is built around*: `saleGateForHerd` never checks whether an animal is dead, there is no `DEADSTOCK` rejection code, and the cull-timing arguments that drive the price curve are not in the agent-visible schema.

## What works

- `sellLivestock` is wired into `manageLivestock` via `LIVESTOCK_ACTION_HANDLERS.sell` (`src/farmbench/tools/livestock/registry-livestock.ts:1449-1456`), and `manage_livestock` is a live, phase-gated tool (`src/farmbench/tools/livestock/livestock.ts:8-21`). The dedicated `cull_livestock` tool (`src/farmbench/tools/registry/animal-care.ts:592-601`) is a second reachable path that settles cash through `recordSale` (`:762-787`).
- `saleGateForHerd` (`src/farmbench/engine/livestock-cohorts.ts:1207-1362`) enforces quarantine (`:1238-1246`), arrival standstill when `gateContext` is supplied (`:1247-1264` — supplied by `send_to_processing` at `src/farmbench/tools/registry/markets.ts:1414-1425`), group withdrawal (`:1265-1293,1346-1354`) and per-head mixed-withdrawal (`:1294-1345`). The `sellLivestock` handler additionally calls `arrivalStandstill` and `herdQuarantined` directly (`registry-livestock.ts:1263-1286`).
- Eligibility failures are explicit codes — `WITHDRAWAL_BLOCKED`, `WITHDRAWAL_ACTIVE`, `COHORT_MIXED_WITHDRAWAL`, `QUARANTINE_BLOCK`, `STANDSTILL_BLOCK` (tool-codes.ts has `QUARANTINE_BLOCK` at `:257`, `WITHDRAWAL_BLOCKED` at `:345`) — not silent no-ops.
- Culling a live herd reduces `head`, appends a `sale` movement, and credits cash (`registry-livestock.ts:1401-1423`); `cull_livestock` also writes `status: 'culled'` genetics records (`animal-care.ts:752-761`). [[lat.md/livestock]] [[lat.md/events-markets#Markets and prices]]

## What is broken or missing for an AI agent

- **No live-vs-dead distinction in the gate.** `saleGateForHerd` checks only disease/withdrawal/standstill; it never inspects `animal.healthStatus === 'dead'` or `animal.status === 'dead'`, even though `advanceAnimalsSeir` writes exactly those values on mortality (`livestock-cohorts.ts:573-580`). A caller can pass a dead individual's id via `animalIds`; the handler only checks that the id is *known* (`registry-livestock.ts:1317-1328`), then posts cash by `head` count regardless of that animal's `healthStatus`. There is no `DEADSTOCK` result code (`tool-codes.ts` has `DISPOSAL_LATE` at `:365` but none for dead-stock sales).
- **Cull timing economics are not in the provider schema.** `sellLivestock` reads `cullClass` and `monthsLate` (`registry-livestock.ts:1227-1240`) and prices through `cullPriceCurve` (`src/farmbench/engine/livestock-ration.ts:1090-1124`: open_cow 0.72×, spent_hen 0.25×, lame_ewe 0.55×, −5%/month late). But `fallbackArgKeysFor('manage_livestock')` (`src/farmbench/tools/input-schema-fallbacks.ts:376-383`) merges only the per-tool keys (`input-schema-fallbacks.json` `tools.manage_livestock`) with `COMMON_TOOL_ARG_KEYS` (`:251-373`); `cullClass` and `monthsLate` are in `raw.all` (dispatch validation) but not in either merged set, so the **closed** provider-facing `inputSchema` (`src/farmbench/tools/registry.ts:234-247`, `additionalProperties:false`) omits them. An agent driving tools from their advertised schema cannot express the cull class or lateness; the price always defaults to `prime`.
- **Buyer standing is untouched by the live-cull sale.** Neither `sellLivestock` (`:1381-1447`) nor `cull_livestock` (`:762-787`) calls `recordSaleReputation`; only `sellLivestockProduct` does (`registry-livestock-sales.ts:758`). [[lat.md/marketing-channels#Direct channels]]
- **No cull-candidate observation** (Stage 1): the agent sees head count, not which animals are open/spent/lame or their condition-derived price.

## How to fix

1. Add an explicit deadstock check in `saleGateForHerd` (`livestock-cohorts.ts:1207-1362`): reject any `animalIds` whose `healthStatus === 'dead'` or `status === 'dead'` with a new `DEADSTOCK_NOT_SALEABLE` code, and register that code in `tool-codes.ts`. Keep `sellLivestock`'s head validation, but verify scoped individuals are alive before posting cash.
2. Add `cullClass` and `monthsLate` to `TOOL_ARG_KEYS_BY_NAME['manage_livestock']` (or to `COMMON_TOOL_ARG_KEYS`) in `input-schema-fallbacks.ts`/`.json`, and add a cull-candidate field to `HerdObservation` so the agent knows which class to send.
3. Call `recordSaleReputation(state, 'livestock_buyer', netRevenueCents)` on the successful `sellLivestock`/`cull_livestock` paths.
4. Add a seeded test: cull an `open_cow` 2 months late via the **advertised schema** and assert the 0.72×0.90 multiplier reaches cash.

## Evidence

Source-verified: `registry-livestock.ts:1227-1240,1317-1328,1401-1447,1449-1456`; `livestock/livestock.ts:8-21`; `animal-care.ts:592-601,752-787`; `livestock-cohorts.ts:573-580,1207-1362`; `registry/markets.ts:1414-1425`; `input-schema-fallbacks.ts:251-373,376-383`; `input-schema-fallbacks.json` `tools.manage_livestock`; `registry.ts:234-247`; `livestock-ration.ts:1090-1124`; `reputation.ts:154-161`; `tool-codes.ts:257,345,365`. Wiki links: [[lat.md/livestock]], [[lat.md/tool-domains#Schema fallbacks]], [[lat.md/events-markets#Markets and prices]], [[lat.md/marketing-channels#Direct channels]].
