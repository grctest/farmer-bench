# Findings and fixes - argument / schema fuzz farmer

## 1. MEDIUM - Engine refusal-code constants are not registered in the tool result-code union

- Evidence (runtime-probed): `src/farmbench/tools/tool-codes.ts#isKnownToolCode` returns false for `FLOWER_BUNCH_ONLY` (`engine/flower-enterprise.ts:52`), `NON_BUSHEL_LOT` (`engine/market-sale-paths.ts`), `COOLER_FULL` and `COOLING_REQUIRED` (`engine/infrastructure-assets.ts`). `src/farmbench/tools/tool-codes.ts#requireToolResultCode` (866-871) throws on an unregistered code, and `src/farmbench/runner/dispatcher.ts:1575-1588` converts an unregistered handler code into `HARNESS_ERROR`.
- Impact: any handler that returns one of these as its top-level `code` produces a harness error instead of a domain refusal. `flowerLotMassPathRefusal` currently has no caller, so this is latent, but a future wiring would trip it.
- Fix: register every emitted `*_CODE` constant in `TOOL_RESULT_CODES`/`DOMAIN_REJECTION_CODES` (or return them as `data.reason` under a registered code such as `PRECONDITION_FAILED`). Add a gate test that statically collects `export const *_CODE = '...'` under `src/farmbench/engine` and asserts `isKnownToolCode` for each.
- Positive regression: `flowerLotMassPathRefusal` on a bunch lot is returned by a tool as a `rejected` domain outcome, not `HARNESS_ERROR`.
- Negative regression: a truly unregistered literal still yields `HARNESS_ERROR`.

## 2. LOW - Alias mirroring leaves the original snake key, which a closed schema may reject

- Evidence (runtime-probed): `normalizeToolArgKeys` keeps `field_id` beside `fieldId`, `lot_id` beside `lotId` and `inventoryLotId`, `quantity` beside `quantityKg`; `validateToolArgs` then validates the normalized object against the tool schema.
- Impact: for hand-written closed schemas declaring only camelCase, the residual key fails `additionalProperties: false` after a successful mirror. Predictable rejection, but the docs say legacy aliases are accepted at dispatch.
- Fix: document the exception, or declare both spellings in closed schemas via `anyOf`/`properties`.

## 3. LOW - Duplicate JSON keys are resolved before the dispatcher

- Evidence: `JSON.parse` keeps the last duplicate key; the dispatcher never sees duplicates.
- Impact: a fuzzer sending `{"acres":1,"acres":999999}` gets 999999 silently. That is standard JSON behavior but worth stating in the tool contract.
- Fix: document it, or use a duplicate-detecting parser at the provider boundary if strictness is desired.

## 4. INFO - `FARMBENCH_STRICT_SCHEMAS` changes the accepted surface

- Evidence: `validateToolArgs` rejects `permissive` tools and narrows the handler surface under `FARMBENCH_STRICT_SCHEMAS=1` (tool-validation.ts:271-286, 144-146).
- Impact: the same call can pass by default and fail under the flag. Operators must know which mode a transcript was produced in.
- Fix: record the flag in run provenance or the tool envelope.

## Checks that held (runtime-probed where marked)

- Alias mirroring without deletion (probed).
- Status derivation for OK/QUEUED/PARTIAL_FILL/UNKNOWN_ID/VALIDATION_ERROR/BANKRUPT (probed).
- Legacy alias canonicalization (probed).
- Unknown enums/types/ranges and blank required alternatives are rejected with structured issues.
- Oversized arguments return `PAYLOAD_TOO_LARGE`; non-serializable or `undefined`-bearing args are rejected.
- Envelopes are discriminated unions with stable failure fields.
- Phase and prerequisite refusals carry the phase/domain and (where available) an enabling tool.
- Dry-run is limited to 11 domains and refused elsewhere (probed domain list).
