# Stage 1 - Contract exposure

Goal: `manageApiaryContracts` exposes `offers`, `accept_contract`, `inspect_contracts` with a schema admitting offer ids, field ids and positive-integer hives; no provider alias is missing.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | one `manage_bees` entry; `invokeApiaryTool` routes `offers`/`accept_contract`/`cancel_contract`/`inspect_contracts` to `manageApiaryContracts` (`src/farmbench/tools/livestock/apiary.ts:18-37`) | source-verified |
| Reachable | pass | needs living colonies for acceptance; offers are catalog/bloom-derived | committed-artifact |
| Executed | pass | offers are generated with stable ids `POLL-<year>-<field>-<start>-<end>` (`registry-apiary-contracts.ts:178`) | source-verified |
| Effective | pass | offer discovery and acceptance mutate persisted contract state | committed-artifact |
| Observable / recoverable | pass | `inspect_contracts` returns `settlementKind`; rejection reasons named | committed-artifact |
| Settled / durable | pass | contract list bounded and validated by `assertApiaryContracts` | committed-artifact |

## Trace

- Tool: `manage_bees action=offers|accept_contract|cancel_contract|inspect_contracts`.
- Owner symbols: `src/farmbench/tools/livestock/registry-apiary-contracts.ts#manageApiaryContracts`; `src/farmbench/tools/livestock/apiary.ts#invokeApiaryTool`.
- Persisted state: `ApiaryPollinationContract[]` (offer id, field id, window, colony ids, status, fee fields).
- Invariants: `src/farmbench/engine/state/invariants-livestock.ts#assertApiaryContracts`.

## Findings

None.
