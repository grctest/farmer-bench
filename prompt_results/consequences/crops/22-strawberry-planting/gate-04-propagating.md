# Gate 4 — Propagating (strawberry)

Neglect reaches the NAV structure, the shared owner-hour pool, provisional lots and the successor field; disease, frost and cross-block spread paths do not exist.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Care/harvest/sell/remove tools propagate to structures, ledger, inventory | `src/farmbench/tools/registry/perennial-blocks.ts#perennialBlockToolEntries` |
| Registration/availability predicate | Owner-hour gate blocks same-day care overload: `OWNER_HOURS_EXCEEDED`, enabling tool `end_day` | `src/farmbench/tools/registry/perennial-blocks.ts#perennialCapacityGate` |
| Handler | `chargePerennialHours` adds 4/2/2/3/2 hours to `workedHoursToday` after each paid action | `src/farmbench/tools/registry/perennial-blocks.ts#chargePerennialHours`, `#PERENNIAL_OWNER_HOURS` |
| Engine mutation | Establishment appends `PERENNIAL-<fieldId>` to `structures`; removal filters it out and posts salvage | `src/farmbench/engine/perennial-blocks.ts#establishBlock`, `#removeBlock` |
| Scheduler/Night caller | Nightly wear writes down `resaleValueCents`, so `removeBlock` salvage reflects shared structure decay | `src/farmbench/engine/perennial-blocks.ts#removeBlock` (salvageBasis `structure-resale`) |
| Persisted state | NAV structure, wellbeing hours, fruit lot with provisional tags, freed field after removal | `src/farmbench/engine/perennial-blocks.ts#blockStructureId`, `#sellPerennialFruitLot` |
| Observation/alert | Prune/thin alerts enumerate every block field, so one neglected block does not hide another | `src/farmbench/engine/perennial-blocks.ts#perennialBlockAlerts` |
| Recovery action | Removing a ruined block frees the field for a successor annual crop; harvest residue history stays on record | `src/farmbench/engine/perennial-blocks.ts#removeBlock` |
| Buyer/disposal gate | Provisional tags travel on the lot into `sellPerennialFruitLot`; MISSING — no pathogen/contamination tag crosses to a successor crop | `src/farmbench/engine/perennial-blocks.ts#harvestBlock` |
| Ledger/NAV settlement | Structure value enters `computeNav` while held; salvage posts equipment-credit/cash-debit once | `src/farmbench/engine/scoring.ts#computeNav`, `src/farmbench/engine/ledger.ts#postLedgerEntry` |

MISSING — frost/winter spread: no injury state, and `FROST_CROP_HARDINESS_C` has no
`strawberry` entry, so exposure cannot reach any field, structure or lot. MISSING —
disease/stand spread: no disease state in `perennial-blocks.ts` and
`ROTATION_PATHOGEN_HOST_GROUPS` has no `strawberry`, so nothing propagates to neighbors
or successors. Recorded as F-C1/F-C2.

Verdict: **Partially functional**

Evidence class: source-verified
