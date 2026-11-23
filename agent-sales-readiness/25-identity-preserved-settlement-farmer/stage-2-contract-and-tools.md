# Stage 2 — Contract and tools

The agent needs all five specialty actions — sign, document, sample, read terms and settle — to be exposed through the dispatcher with arguments a provider can actually send. Registration and dispatch are genuinely live: the group is spread into `TOOL_REGISTRY` and handlers mutate real state. The break is at the schema boundary: `sign_specialty_contract` has no generated provider argument for the programme it must sign, and document filing is a literal checkbox rather than an evidence check.

## What works

- `specialtyMarketToolEntries` defines five tools with orders 31.5–33: `sign_specialty_contract`, `file_specialty_document`, `sample_lot`, `get_specialty_terms`, `settle_specialty_contract` (`src/farmbench/tools/registry/markets-specialty.ts:281-981`); the group is spread once at `src/farmbench/tools/registry.ts:144` and sorted into the immutable registry at `:359-408`. Dispatcher `findTool(name)` resolves by tool name (`:447-448`), so all five are reachable; phases are `M/A/E` (and `*` for terms), so no phase gate blocks them ([[lat.md/tool-catalog#Markets and logistics]], [[lat.md/simulation#Phase clock]]).
- Signing creates a real `SignedSpecialtyContract` with a generated id, `signedYearIndex`/`signedDay`, `documents:[]`, `settledLotIds:[]` and the full programme terms in the response (`markets-specialty.ts:317-342`); the cap is 12 contracts (`:69,309-316`).
- `file_specialty_document` validates the document against `specialtyProgrammeTerms(...).documents`, is idempotent, and returns `remaining` (`markets-specialty.ts:349-408`). `sample_lot` persists SKU/isolation/cleanout/off-type/refuge/audit evidence on **both** the lot and its field (`markets-specialty.ts:99-131,460-477`).
- Settlement binding is real: a `contractId` must name a `signed` contract, every published document must be filed, and a lot cannot settle twice (`markets-specialty.ts:641-683`); after settlement the lot id is appended to `contract.settledLotIds` (`:1146-1167`).

## What is broken or missing for an AI agent

- **F-04 — the sign tool's advertised schema omits its only input.** `sign_specialty_contract` reads `programmeId`/`programme`/`program` (`markets-specialty.ts:293-298`), but it has no `inputSchema` and no entry in `src/farmbench/tools/input-schema-fallbacks.json` (`tools` map has 372 names, including `get_specialty_terms` and `settle_specialty_contract` but not the sign/document/sample tools). Its provider schema is generated from `['action'] ∪ COMMON_TOOL_ARG_KEYS` (`input-schema-fallbacks.ts:376-383`), and `COMMON_TOOL_ARG_KEYS` (`:251-373`) contains none of the three spellings. Dispatcher validation is broad (`validationSchemaFor`, `src/farmbench/tools/registry.ts:294-303,390`; `src/farmbench/runner/tool-validation.ts:57`), so a hand-crafted call with `programmeId` works — but a schema-conformant provider has no way to learn the parameter and gets `UNKNOWN_PROGRAMME` with `enablingTool:'get_specialty_terms'` (`markets-specialty.ts:303-307`). `file_specialty_document` and `sample_lot` are less exposed but survive because `contractId`, `contract_id`, `lotId`, `lot_id`, `document` and `action` are in the common set.
- **F-09 — filing is a string checkbox.** `file_specialty_document` only checks `terms.documents.includes(document)` (`markets-specialty.ts:371-383`); it does not read the field/hygiene/seed-lot state that the settlement gates later derive. An agent can file `cleanout_log` without cleaning anything and `off_type_sample` without sampling. The actual cleanout/off-type evidence is recomputed at settlement (`:258-265`), so the paperwork is a gate on strings, not on evidence ([[lat.md/compliance-trade#Specialty contracts and identity preservation]]).
- The `reserveSlot` branch of settlement records a delivery intent without cash (`markets-specialty.ts:582-606,999-1043`); it is reachable but is not a contract binding in the sales sense (see stage 7).
- No tool surfaces the full list of signed contracts; an agent that loses the sign response cannot recover `contractId` (stage 1, F-03).

## How to fix

- Add explicit fallback JSON entries (or hand-written `inputSchema`) for `sign_specialty_contract` (`programmeId`, `programme`, `program`, optional `deliverySlot`, `priceBasis`), `file_specialty_document` (`contractId`, `document`) and `sample_lot` (`lotId`, `contractId`, `programmeId`), and add `programmeId|programme|program` to `COMMON_TOOL_ARG_KEYS` as a backstop ([[lat.md/tool-domains#Schema fallbacks]]).
- Keep `file_specialty_document` but return an `evidence` summary from `deriveIdentityRecord` and reject a filing whose underlying state signal is absent, or relabel it as a transparent paperwork flag rather than an "acceptance" gate.
- Add `get_specialty_status` so signed contracts can be recovered after the sign response, and assert in a provider-schema test that every `stringArgAny` key of each specialty tool appears in its generated schema.

## Evidence

Source-verified: `markets-specialty.ts:69,99-131,281-408,460-477,641-683,999-1043,1146-1167`; `registry.ts:144,294-303,359-408,447-448`; `input-schema-fallbacks.ts:251-383`; `input-schema-fallbacks.json` (`tools` map); `tool-validation.ts:57`. The `--seed 1` probe exercised only the noop driver (F-12). [[lat.md/tool-catalog#Markets and logistics]] [[lat.md/tool-domains#Registry groups]]
