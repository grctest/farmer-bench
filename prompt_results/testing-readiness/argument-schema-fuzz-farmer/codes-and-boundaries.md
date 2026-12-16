# Result codes, envelopes, phase gating, discoverability

Docs: `lat.md/tool-domains.md#Result codes`; `lat.md/public-api.md#Tool envelopes`; `lat.md/error-model.md`.
Source: `src/farmbench/tools/tool-codes.ts`, `registry-types.ts`, `runner/dispatcher.ts`, `engine/flower-enterprise.ts`, `engine/infrastructure-assets.ts`, `engine/market-sale-paths.ts`.

## Observed

### Code stability - guarded (runtime-probed)

`toolStatusForCode` derives `ok`/`queued`/`partial`/`rejected`/`error` consistently: success and informational codes are ok-ish, `QUEUED` and `PARTIAL_FILL` are special-cased, harness-fault codes are `error`, and domain/boundary refusals are `rejected` (probe output in the README). `canonicalToolCode` normalizes legacy aliases (e.g. `UNKNOWN_ID` -> `NOT_FOUND`); the dispatcher leaves legacy codes on the wire for stability while `requireToolResultCode` refuses unregistered codes.

### Unregistered handler codes - latent harness error

Runtime probe: `isKnownToolCode` is **false** for `FLOWER_BUNCH_ONLY`, `BUNCH_ONLY`, `NON_BUSHEL_LOT`, `COOLER_FULL` and `COOLING_REQUIRED`. These are real engine constants:

- `flower-enterprise.ts#FLOWER_BUNCH_ONLY_CODE = 'FLOWER_BUNCH_ONLY'`;
- `market-sale-paths.ts#NON_BUSHEL_LOT_CODE`;
- `infrastructure-assets.ts#COOLER_FULL_CODE` / `#COOLING_REQUIRED_CODE`.

`envelope` calls `requireToolResultCode(canonical)`, which throws `TypeError: Unregistered tool result code` for such a value; the dispatcher would classify that throw as `HARNESS_ERROR`. Today `flowerLotMassPathRefusal` has no caller outside its module, so the path is latent rather than live. `NON_BUSHEL_LOT` appears in engine data/reasons and `COOLING_REQUIRED` as a pause reason, which is why the gap has not fired.

### Envelopes - guarded

`ToolEnvelope` is a discriminated union on `ok`; failures intersect with `ToolFailureData` (`reason`, `message`, `tool`, `issues[]`, `harness`, `enablingTool`, `ignoredArgs`, `unsupportedArgs`, `rawCode`, `rolledBack`, `failedIndex`). `isSuccessfulEnvelope`/`isFailedEnvelope` narrow without casts. Every envelope carries `status`, `code`, `stateHash`, `navCents`, `roundsUsed`, `roundsLeft`, `phaseClosing`, optional `advisory` and `availableTools`.

### Phase and availability - guarded

`isToolAvailableInPhase` normalizes phase codes; the dispatcher refuses out-of-phase calls with `PHASE_NOT_ALLOWED` and a declared phase, and Night mutations with the night reason. Prerequisite domains refuse with `TOOL_NOT_AVAILABLE` plus active domains and an enabling tool for livestock.

### Discoverability - partially guarded

Most refusals name an `enablingTool` (e.g. `advance_one_day`, `hire_worker`, `order_input`, `manage_sprayer register`), and `scripts/check-enabling-tools.ts` ratchets the remaining debt. Some refusals still lack a next tool by design (malformed input, unknown identifiers, terminal limits, harness faults), which are allowlisted.

## Verdict

- code stability: **guarded**
- code registry coverage: **gap** (see findings)
- envelopes: **guarded**
- phase/availability: **guarded**
- discoverability: **partially guarded** (ratcheted)
