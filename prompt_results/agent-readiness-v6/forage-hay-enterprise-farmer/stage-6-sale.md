# Stage 6 — Sale

Audit frame: seed `--seed 1` (recorded only; **not executed**) · ruleset `standard` · opening scenario default (not probed) · horizon 365 days. Labels: source-verified / committed-artifact / historical; runtime not re-probed.

## Trace and evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | All named tools resolve to exactly one registry entry with matching actions/aliases. | src/farmbench/tools/registry.ts#TOOL_REGISTRY | source-verified | Pass |
| Reachable | Phase locks, domain prerequisites, capacity and inventory/cash gates let a correct agent arrive without hidden state. | src/farmbench/tools/registry.ts#availableToolsForState | source-verified | Pass |
| Executed | Dispatcher validation/normalization routes to the real handler; work orders bind resources or queue with an activation path. | src/farmbench/runner/dispatcher.ts#invokeTool | source-verified | Pass |
| Effective | Price/RFV/spoilage engine-derived and caller prices ignored, but certification `cropId` is caller-declared (F23-01), letting a buyer-selected premium apply. | src/farmbench/engine/certifications.ts#resolveCertificationSale | source-verified | Partial |
| Observable / recoverable | Observations, status reads, deadlines and enabling tools disclose prerequisites; rejections are specific and non-destructive. | src/farmbench/engine/observe.ts#buildObservation | source-verified | Pass |
| Settled / durable | Cash/inventory post once; invariants validate state at commit and across the next tick. | src/farmbench/engine/state/invariants.ts#assertStateInvariants | source-verified | Pass |
| Repeatable / economical | Second cycle structurally available; persona economics not verifiable (committed-artifact). | README.md / docs/reference/scripted-year-baseline.json | committed-artifact | Not verifiable |

## Complete trace

- **Public tool/action + schema** — `sell_forage` for `hay`/`silage`.
- **Registration and availability predicate** — Sale requires a real lot, positive quantity, lien clearance and no wet-bale combustion block.
- **Handler** — `sellSpotLot` consumes the lot and posts cash once.
- **Engine mutation / Night caller** — Sale settles synchronously.
- **Persisted state and invariants** — Lot consumed once; balanced posting at commit.
- **Observation/alert** — Rejections specific (`lien`, `WET_BALING_COMBUSTION_RISK`, unknown product).
- **Ledger/NAV settlement** — Cash/crop-sales posting once.
- **Exact source symbol / evidence class** — registry/markets.ts#marketsToolEntries (sell_forage), engine/markets.ts#sellSpotLot, engine/certifications.ts#resolveCertificationSale, engine/lender.ts#lienSaleGuard — source-verified

## Stage verdict

Partially functional: sale execution sound, but certification identity used for premium is caller-controlled.

## Findings touching this stage

- **F23-01 (High):** caller `cropId` feeds `resolveCertificationSale` instead of lot provenance.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/lender.ts#warehouseReceiptKey`, `src/farmbench/engine/lender.ts#recordWarehouseReceipt`, `src/farmbench/engine/observe-alerts.ts#VALUE_ADDED_PENDING_EXPIRY_DAYS`. Historical stage analysis above is retained; no runtime probe was run.
