# Stage 1 - Contract exposure

Does the public `manage_bees` surface expose `offers`, `accept_contract`,
`cancel_contract` and `inspect_contracts` with a schema admitting offer ids, field ids
and positive-integer hives?

**Stage verdict: fully functional** (source-verified; runtime not re-probed).

## Evidence matrix

| Gate | Evidence | Class | Status |
|---|---|---|---|
| Exposed - tool | exactly one `manage_bees` entry (`src/farmbench/tools/livestock/apiary.ts:46`, order 82) | source-verified | pass |
| Exposed - routing | `invokeApiaryTool` routes `offers`, `accept_contract`, `cancel_contract`, `inspect_contracts` to `manageApiaryContracts` (`apiary.ts#invokeApiaryTool`) | source-verified | pass |
| Exposed - schema | generated closed schema from `input-schema-fallbacks.json` for `manage_bees` plus `COMMON_TOOL_ARG_KEYS`; includes `action`, `offerId`, `hiveCount`, `fieldId`/`field_id`, `cropId`/`crop_id`, `contractId`/`contract_id` | source-verified | pass |
| Reachable - phase | tool phase `M/A/E`; contract actions are not phase-blocked inside the handler | source-verified | pass |
| Reachable - catalog | missing apiary catalog returns `VALIDATION_ERROR` with a named reason (`offers`) | source-verified | pass |
| Executed - offers | returns offers with `offerId`, year/day window, fee/hive, `maxHives`, optional field/crop/acres/`requiredHives`, `observationOnly` and `settlementRisk` (`pollinationOffers`) | source-verified | pass |
| Executed - accept | validates offer freshness, window, `hiveCount`, capacity and colony availability before mutation | source-verified | pass |
| Executed - cancel | validates contract existence, accepted status and window; refunds and releases seams | source-verified | pass |
| Executed - inspect | returns the persisted contract list (including `settlementKind`) | source-verified | pass |
| Observable / recoverable | rejection codes `STALE_OFFER` (with `freshOfferId`), `POLLINATION_WINDOW_ELAPSED`, `OVER_CAPACITY`, `NO_LIVING_COLONIES`, `DUPLICATE_YEAR`, `INSUFFICIENT_FUNDS` (with enabling tools) | source-verified | pass |
| Settled / durable | contract rows persist on `state.apiaryContracts` | source-verified | pass |

## Trace

- Public tool/action: `manage_bees action=offers|accept_contract|cancel_contract|inspect_contracts`.
- Registration: `src/farmbench/tools/livestock/apiary.ts:46`.
- Handler: `src/farmbench/tools/livestock/registry-apiary-contracts.ts#manageApiaryContracts`.
- Engine: `pollinationOffers`, `ecosystem`-free pure helpers in the same file;
  `src/farmbench/engine/bees.ts#requiredHivesPerAcre`,
  `src/farmbench/engine/calibrated-livestock.ts#calibratedPollinationFeeCentsPerHive`.
- Persisted state: `state.apiaryContracts`, `state.apiarySeams`.

## Notes

- The offer id encodes year, field and window, so a shifted window is detectable as
  `STALE_OFFER`.
- No provider alias is missing: the handler and fallback schema both accept the
  snake/camel spellings used by `stringArgAny`.
