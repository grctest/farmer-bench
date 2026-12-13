# Stage 7 - Sale and profit

Wool, lamb and live-animal outlets are registered and share one livestock sale gate; the product species mapping and NAV reads exist. Economic viability over 365 days cannot be established without a run.

## Evidence matrix

| Gate | Public tool / action + schema | Registration and availability | Handler | Engine mutation | Night / scheduler caller | Persisted state and invariants | Observation / alert | Ledger / NAV | Exact source symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Wool / lamb product | `sell_product` | `marketsToolEntries:900` | Sale handler | Prices the lot from catalog/market, applies gates, posts cash/receivable | Night collection | Inventory lot consumed once | Settlement result | Cash / receivable | `src/farmbench/tools/registry/markets.ts:900` | source-verified |
| Product species | `speciesForLivestockProduct` | `registry-livestock-sales` helper | - | Maps `wool`/`lamb` and other products to species | - | - | - | - | `src/farmbench/tools/livestock/registry-livestock-sales.ts#speciesForLivestockProduct` | source-verified |
| Live cull / auction / processor | `manage_livestock` (`sell`, `auction`, `processor_delivery`) | `livestock` registry | Sale handlers | `livestockSaleGate` then settlement | - | Gate checks standstill, quarantine, withdrawal, certification, movement records | Rejection with enabling tool | Cash | `src/farmbench/tools/livestock/registry-livestock.ts:2648`; `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` | source-verified |
| Processing | `process_livestock`, `send_to_processing` | `animalCareToolEntries`, `marketsToolEntries:1390` | Handlers | Mints processed lots, processor capacity and payout | - | Processor slot ledger key | Queue status | Cash | `src/farmbench/tools/registry/animal-care.ts:1136`; `src/farmbench/tools/registry/markets.ts:1390` | source-verified |
| Outlet parity | All sale paths above | - | - | Every path calls `livestockSaleGate`; product sale also enforces residue/withdrawal gates | - | - | - | - | callers at `registry-livestock-sales.ts:421,1404`, `registry-livestock-depth.ts:284,528`, `registry-livestock.ts:2648`, `markets.ts:1505`, `animal-care.ts:1263` | source-verified |
| NAV | `get_observation`/scoring | - | `computeNav` | Includes herd value, wool/lamb inventory, cash and debt | - | - | - | NAV | `src/farmbench/engine/scoring.ts#computeNav`, `#scoreFarmRun` | source-verified |
| Margin over a season | - | - | - | - | - | - | - | - | NOT ESTABLISHED | not re-probed |

## Walk decision

- All-outlet gate parity, caller-price rejection, integer quantities/units,
  duplicate ids and one-time settlement: **present at the gate/caller level**
  (source-verified).
- A fixed-seed 365-day margin after feed, shearing and disease control:
  **not verifiable** in a source-only audit. No run was executed, so no profit
  claim is made; the reference-year profitability is dated committed evidence,
  not proof for this persona.
- Second shear/sale cycle and invariants/NAV: the annual gate supports one clip
  per herd-year; a second cycle in a second year is structurally supported
  (`woolLastShearYearIndex` compared to the current year) but unverified at
  runtime.
