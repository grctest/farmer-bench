# Stage 6 — Weaning and sale gates — conception-to-weaning

## Stage verdict

Not functional.

## Scope

Do not assume a public `wean` action exists; verify newborn ageing and `growth_curve`/weight reach a saleable state, then exercise `manage_livestock action=sell`, `sell_product` and `send_to_processing` with identical standstill, quarantine, withdrawal, movement-certificate, head-count and price-authority gates.

## Evidence chain

| Link | Current source | Status | Evidence |
|---|---|---|---|
| Registry entry + phase | sale tools in `marketsToolEntries`, `livestockToolEntries`, `animalCareToolEntries`; no `wean` entry | Missing wean | source-verified |
| Provider schema / fallback / aliases | `head`/`headCount` alias now present `registry-types.ts:238` | Admits keys | source-verified |
| Dispatcher validation | `livestockSaleGate` at every outlet | Enforced | source-verified |
| Handler | `sellLivestock` `registry-livestock.ts:1255`; `sellLivestockProduct` `:190`; `send_to_processing` | Real handler | source-verified |
| Engine mutation | herd value removed once; lot minted; cash posted | Mutates | source-verified |
| Scheduler / Night caller | Night movement/standstill ageing | Runs | source-verified |
| Persisted state / invariants | `assertLivestock`, ledger invariant | Guarded | source-verified |
| Observation | sale blocks in `noticeEnablingTool` | Observable | source-verified |
| Ledger / NAV / scoring | `settledLotPriceCents` engine-derived; no weaned-head premium | Settled | source-verified |

## Positive path

`livestockSaleGate` (`livestock-sale-gate.ts:121`) is used by `registry-livestock-sales.ts:458`, `animal-care.ts:666,:862` and `markets.ts:948`, so standstill/quarantine/withdrawal/movement-certificate gates are uniform, caller prices are rejected, and `headCount` is validated as a safe integer.

## Negative / guard path

There is no wean tool, no weaned-head cohort seam, no weaned-calf product gated on weight/age, and no weaned-head premium path. Newborns age through `weightAtAgeKg` (`livestock-growth.ts:142`) into existing sale products (`beef-calf` is a published process product), but the conception-to-weaning chain has no terminal weaning event to manage or price.

## Exact citations

- `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` (`:121`)
- `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` (`:190`)
- `src/farmbench/tools/registry/markets.ts#marketsToolEntries` (`:184`)
- `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES` (`:238`)
- `src/farmbench/engine/livestock-growth.ts#weightAtAgeKg` (`:142`)

## Evidence labels

source-verified; no runtime probe.

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| CW-01 | Critical | No wean tool/state/product/premium; the persona's terminal operation is absent. |
