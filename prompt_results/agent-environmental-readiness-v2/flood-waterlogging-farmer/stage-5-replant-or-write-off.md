# Stage 5 — Replant or write-off

Drowned stands must trigger a real replant or abandonment settlement.

**Design intent:** `lat.md/crops.md#Planting timing and weather losses` documents replant triggers and failed stands; `lat.md/land-water.md#Drainage` covers recovery.

**What works (source-verified):** drown kill sets the stand to `failed` when `pondDepthMm >= DROWN_POND_MM` (`agronomy.ts:1361`), and `get_replant_advice` (`tools/registry/observability.ts:2451`) now returns crusting/emergence loss, population versus trigger and season feasibility. `replant_field` exists as a flood playbook action id (`emergency-response.ts:138`) and `replantCostCents` is priced (`registry-work-order-planting.ts:608`).

**What is broken (source-verified, Low):** the `replant_field` playbook action only charges cost and applies a playbook asset effect through `respondToIncident` (`emergency-response.ts:318-408`); it does not re-create the crop stand. Actual stand recovery still goes through a plain `plant_field` work order. The old "no dedicated replant tool" finding is therefore only partially resolved: an advice tool and an action id now exist, but no dedicated mutation-backed replant tool does (F-5).

**Fix:** add a `replant_field` work-order alias that requires the failed-stand precondition and performs the real stand mutation, or document the standard `plant_field` path explicitly in `lat.md/tool-catalog.md`.

**Verdict:** write-off is real; replant is advice plus a charged playbook action, not a dedicated stand mutation.
