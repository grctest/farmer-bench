# Stage 3 — Seed and refuge

Audit frame: `--seed 1` (recorded only, not executed) · `standard` · default opening (not probed) · 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | `order_input`, `relicense_seed`, `get_input_market` resolve once with refuge aliases in schema. | src/farmbench/tools/registry/inputs.ts#inputsToolEntries; src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor | source-verified | Pass |
| Reachable | Seed order requires catalogue SKU and refuge compliance before acceptance. | src/farmbench/engine/input-market.ts#seedOrderRefugeCheck | source-verified | Pass |
| Executed | `deliverDueInputOrders` delivers next morning; `requireSeedInventoryForPlantOrder` gates planting. | src/farmbench/engine/input-market.ts#deliverDueInputOrders / #requireSeedInventoryForPlantOrder | source-verified | Pass |
| Effective | `refugeOrderGate` uses persisted refuge acres and ignores caller attestations (V25-02 fixed); saved-trait licensing enforced. | src/farmbench/engine/input-market.ts#refugeOrderGate | source-verified | Pass |
| Observable / recoverable | `REFUGE_REQUIRED`/`REFUGE_SHORTFALL` with enabling `order_input`; relicensing names the receipt requirement. | src/farmbench/engine/input-market.ts#refugeOrderGate | source-verified | Pass |
| Settled / durable | Seed inventory and applications persist; invariants at commit. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | Second seed order available; profitability not verifiable. | README.md | committed-artifact | Not verifiable |

## Stage verdict

Fully functional.

## Findings touching this stage

None in current source.
