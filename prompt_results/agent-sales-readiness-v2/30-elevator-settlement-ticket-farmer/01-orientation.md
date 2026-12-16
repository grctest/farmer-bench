# Stage 1 — Orientation

Question: are lot moisture, dockage and defect flags visible in observation before a haul is booked?

## What works

- **source-verified** Inventory lots publish moisture, grade, value and storage provenance through the inventory observation slice; `get_inventory` returns the lot records.
- **source-verified** `get_elevator_matrix` publishes each destination's free receiving capacity and ranks destinations (`receivingDestinationCapacities`, `rankHaulDestinations` in `src/farmbench/tools/registry/logistics.ts`, per `lat.md/marketing-channels.md:77`).
- **source-verified** The settle tool's result prints the full ticket: grade, `gradeDiscountCents`, `canonicalGradeHaircutCents`, `extraDockageCents`, cracked %, moisture spread, mycotoxin risk and queue cost (`logistics.ts:2090-2125`).

## What is missing for an agent

- **source-verified** The pre-haul readouts do not show the elevator's defect probability or the expected bin-mixing downgrade; the agent learns the revealed defect only from the settlement result.
- **source-verified** The mycotoxin risk index is shown only at settlement, not in observation before hauling.

Fix: publish `inspectionDefectReveal`'s `defectRate` and the bin-mixing grade projection as a pre-haul advisory on `get_elevator_matrix`.
