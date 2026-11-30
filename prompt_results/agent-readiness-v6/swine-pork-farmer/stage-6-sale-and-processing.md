# Stage 6 — Sale and processing

Audit frame: `--seed 1` (recorded, not executed) · `standard` · `herd` · default opening · 365 days. Evidence **source-verified** unless labelled; runtime not re-probed.

Stage verdict: **Fully functional by source**.

## Scope

Compare `manage_livestock action=sell|auction`, `send_to_processing`, `manage_livestock action=collect product=pork unit=kg`, `sell_product product=pork`; authoritative sale gate, movement certificates, standstill/quarantine/withdrawal parity, integer heads/lots, processor capacity and receivables. Curing via `process_livestock` → `build_processing_line` → `process_value_added_batch` → `sell_product`.

## Evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | Every named outlet registered once; sale/product actions admitted by schemas. | `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct`; `src/farmbench/tools/registry/markets.ts#marketsToolEntries` | source-verified | Pass |
| Reachable | Sale gate, movement certificate and standstill/withdrawal prerequisites enforced before any outlet. | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`; `src/farmbench/engine/livestock-health.ts#checkLivestockSaleAllowed`; `src/farmbench/engine/livestock-movements.ts#issueMovementCertificate` | source-verified | Pass |
| Executed | Live-animal, auction, product, collect and carcass handlers consume graded lots with integer quantities. | `registry-livestock-sales.ts#sellLivestockProduct` / `#speciesForLivestockProduct`; `registry-livestock-depth.ts#manageLivestockDepth` | source-verified | Pass |
| Effective | Processor capacity and acceptance gate carcass delivery; value-added batch consumes raw kg and sets finished-good value. | `src/farmbench/engine/livestock-processing.ts#processorDeliverySlots` / `#processorDeliveryAcceptance`; `src/farmbench/engine/value-added-processing.ts#processValueAddedBatch` | source-verified | Pass |
| Observable / recoverable | Rejections name specific enabling tools (release lien, clear standstill, withdraw). | `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` | source-verified | Pass |
| Settled / durable | Each outlet posts cash/receivable once; `advanceProcessingNight` settles finished lots; no caller-forged price/weight. | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; `value-added-processing.ts#advanceProcessingNight` | source-verified | Pass |
| Repeatable / economical | Second sale/curing cycle structurally available; margin not probed. | README.md | committed-artifact | Not verifiable |

## Complete trace

- **Public tool / action and schema:** `sell`, `auction`, `send_to_processing`, `collect(product=pork, unit=kg)`, `sell_product(product=pork)`, plus value-added chain tools.
- **Registration / availability predicate:** active livestock/markets/processing domains; gate checks precede settlement.
- **Handler:** livestock sale product handler derives species and price from state; processor handlers enforce capacity and lot identity.
- **Engine mutation:** lots consumed, receivables/cash posted, finished-good lots created.
- **Scheduler / Night caller:** `advanceProcessingNight` advances curing shelf life and settlement.
- **Persisted state / invariants:** unique lot ids; `assertStateInvariants` after mutation.
- **Observation / alert:** processor queue and notices with enabling tools.
- **Ledger / NAV / settlement:** single cash/receivable posting per sale; inventory and structures in NAV.

## Positive path

Clear withdrawal, sell graded pork through `sell_product`, then cure a raw lot into a finished lot and sell once; cash and inventory tie exactly.

## Negative / guard path

Active standstill, lien or withdrawal blocks every outlet with a specific code; no lot or ledger mutation occurs.

## Findings raised in this stage

None. See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence caveat

Source-only at `b170effb`; runtime **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/livestock-breeding.ts#thiConceptionPenalty`, `src/farmbench/engine/livestock-breeding.ts#gestationLossProbability`, `src/farmbench/engine/livestock-welfare.ts#WELFARE_MINIMUM_STANDARD`, `src/farmbench/engine/livestock-husbandry.ts#DISPOSAL_COMPOUND_DEADLINE_DAYS`. Historical stage analysis above is retained; no runtime probe was run.
