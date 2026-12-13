# Findings and fixes

Counts: Critical 0, High 0 open, Medium 0, Low 2.

## F26-A - Low - Custom-job field effect looks up a field by the prefixed client id

- **Evidence (source-verified):** `src/farmbench/engine/custom-job-market.ts#customJobFieldEffect` (`:149-155`) finds a field with `candidate.id === offer.clientId || candidate.parcelId === offer.clientId`. Published offers set `clientId = neighbour:<id>` (`:230,263`), while the adjacent standing path strips the prefix: `const canonicalClient = offer.clientId.replace(/^neighbour:/, '')` (`:364`). Field/parcel ids are farm entities, not neighbour-prefixed ids.
- **Impact:** the field-effect branch resolves only if a field or parcel id literally equals `neighbour:<id>`; otherwise an accepted clean job settles cash but silently produces no work order or field effect. Revenue is unaffected, so this is Low.
- **Exact fix:** in `customJobFieldEffect`, resolve the field with the canonical client id (`offer.clientId.replace(/^neighbour:/, '')`) and, when no field matches, return an explicit `fieldEffectSkipped` reason in the tool data instead of null silently.
- **Positive regression:** Add a neighbour-owned field whose id equals the canonical neighbour id, accept a clean job -> a work order id is returned and the field operation is applied.
- **Negative regression:** No matching field -> the result carries an explicit skip reason and no work order, and cash still posts exactly once.

## F26-02 - Low - `quote_custom_job` / `accept_custom_job` have no hand-written schema or fallback entry

- **Evidence (source-verified):** `src/farmbench/tools/registry/market-channels.ts:1386-1425` declares no `inputSchema`; `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` has no entry for either name, so both fall back to `COMMON_TOOL_ARG_KEYS`. That common set includes `offerId` (`:1262`) and `id`, so the provider can still express the offer argument.
- **Impact:** latent schema drift and weaker typed validation; no reachability failure was established.
- **Exact fix:** add `TOOL_ARG_KEYS_BY_NAME` entries for both tools with `offerId`, `offer_id`, `id`, `hours`, `completed`, `daysLate`, or give each entry a hand-written closed `inputSchema`.
- **Positive regression:** Provider schema for `accept_custom_job` advertises `offerId` with a typed string and dispatch accepts `offer_id` through alias normalization.
- **Negative regression:** An undeclared key (e.g. `rateCents`) is rejected rather than silently ignored.

## Carried-forward item now verified resolved

- **F26-01 (prior High):** `customJobFieldEffect` now maps the offer service through `FIELD_SERVICE_CONTRACTOR` and preserves the ordered operation (`custom_harvest` -> `combine_harvest`) instead of replacing it with `till` (`custom-job-market.ts:137-201`). Source-verified resolved.
