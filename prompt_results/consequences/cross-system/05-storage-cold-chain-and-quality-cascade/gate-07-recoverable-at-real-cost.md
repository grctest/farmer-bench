# Gate 07 — Recoverable at real cost

Gate 7 requires that drying, aeration, cooling, cleanout and disposal are reachable, bounded and charged once.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Dry grain | Paid drying restores storability with bounded gain and history retained | `src/farmbench/engine/drying.ts#dryGrainLot` |
| Aerate | Paid aeration is charged once and bounded | `src/farmbench/engine/drying.ts#aerateGrainLot` |
| Cool/repair | Cooler repair and cooling restore cold chain at cost | `src/farmbench/engine/infrastructure-assets.ts#flowerCoolingGate` |
| Process lot | Postharvest processing grades at cost with retained history | `src/farmbench/engine/postharvest.ts#processHarvestLot` |
| Cleanout | Bin cleanout and changeover are priced once | `src/farmbench/engine/bin-entry.ts#binEntryAllowed` |
| Dispose | Condemned disposal removes the lot at a charge with no value mint | `src/farmbench/engine/waste-system.ts#chargeWasteDuty` |
| Honey wait | Waiting out the hold clears only the hold, not taint grade | `src/farmbench/engine/apiary-quality.ts#honeyGrade` |
| Fish cull | Culling poor-health stock costs labour without minting grade | `src/farmbench/engine/animal-enterprises.ts#fishGrade` |
| Idempotency | Retry of drying/settlement posts energy and grade once | `src/farmbench/engine/elevator.ts#elevatorSettlementTicketId` |
| History | Recovery never silently restores premium or erases history | `src/farmbench/engine/drying.ts#effectiveGradeForLot` |

Verdict: Partial

Evidence class: source-verified
