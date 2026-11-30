# Stage 2 — Transplants (source-verified)

Control: seed **1** recorded (not executed), ruleset **`standard`**, scenario **`standard`**, canonical `buildStartingState`, 365 days / 1460 ticks; runtime **not runtime-probed**.

Flower transplants are a compatible, one-time, work-order-driven establishment route.

| Claim | Public tool / source symbol | Evidence class | Status |
|---|---|---|---|
| flower transplant compatibility | `engine/transplants.ts#TRANSPLANT_CROPS` includes flower profiles | source-verified | **HI-04 fixed** |
| raise/plant + batch dating/expiry | `raiseTransplants`, `plant_transplants`, batch cell/days-to-ready | source-verified | supported |
| one-time batch consumption | `engine/transplants.ts#useTransplantBatch` | source-verified | supported |
| establishment bonus | transplant profile establishment bonus | source-verified | supported |
| work-order activation (not silent helper) | `tools/registry/crop-animal-expansion.ts#cropAnimalExpansionToolEntries`, `applyCropWorkOrderCompletion` | source-verified | supported |
| alerts | `engine/transplants.ts#transplantAlerts` | source-verified | supported |

**Trace:** `raise_transplants` → dated batch → `plant_transplants` work order → activation → one-time `useTransplantBatch` consumption → field stand → observation. Cell/capacity limits reject over-planting non-destructively; planted stand persists through the tick.

**Verdict: supported (HI-04 resolved; no open finding).** Economics not verifiable from source.

## Renewal (current source)

Renewed 2026-11-30: this stage is fully functional in current source; no renewed finding touches it. Current symbols: `CROP_POLLINATION`, `requiredHivesPerAcre`, `canonicalPollinationFactor`, `bloomSprayHiveRisk`, `contractBloomSpray`. Historical stage analysis above is retained.
