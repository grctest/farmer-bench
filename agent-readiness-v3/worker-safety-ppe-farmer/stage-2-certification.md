# Stage 2 — Certification

Intended behavior: dangerous assignments (spraying, WPS handling, hauling, equipment operation) are gated on safety certificates; certified operators get a halved hazard rate; and the agent can earn certificates through paid, seeded exams. The intent lives in `lat.md/environmental-systems.md#Worker safety`, `lat.md/machinery-labor.md#Worker skill, authority, and standing rosters` and `lat.md/scheduler.md#Scheduling loop`.

## What works now

- **The required-cert set is published.** `SAFETY_CERTIFICATIONS = ['sprayer_applicator','cdl','equipment_training','wps_handler']` (`src/farmbench/engine/safety.ts:55-60`) and is returned by `get_safety_status` (`src/farmbench/tools/registry/observe.ts:1160`).
- **The safety gate is real.** `evaluateWorkSafety` (`src/farmbench/engine/safety.ts:65-94`) maps `pesticide_handling -> wps_handler`, `truck_transport -> cdl` (when `cdlRequired`), `equipment_operation -> equipment_training`, and `spray -> sprayer_applicator` (`:97-110`). Road closure is intentionally not modeled (`ROAD_CLOSURE_WONT_WIRE`, `src/farmbench/engine/safety-system.ts:46-66`), which matches the docs.
- **Hire-time certification lands on the worker.** `hire_worker` accepts `certifications`/`certs` and stores them (`src/farmbench/tools/registry/labor.ts:181-295`); seed-1 probe hired W-1 with `equipment_training` and `sprayer_applicator`.
- **The exam path is a real state mutation.** `manage_workforce action=certify` (`src/farmbench/tools/registry/workforce.ts:149-170`) calls `attemptCertification` (`src/farmbench/engine/workforce.ts:402-499`): it charges `CERT_EXAM_COST_CENTS` to the `professional_fees` ledger account, rolls a seeded pass on the `labour.cert` stream, and on a pass raises `skill` and appends the certificate. Seed-1 probe: `certify(W-1, equipment_training)` returned OK and W-1's cert list grew from `[]` to `["equipment_training"]`.
- **Activation enforces both spray certs.** Work-order activation refuses a spray order without `sprayer_applicator` (`NOT_CERTIFIED`) and then runs `evaluateWorkSafety` for `pesticide_handling`, returning `REGULATORY_BLOCK` without WPS handling (`src/farmbench/tools/registry-work-order-activation.ts:215-250`).
- **The certified-rate multiplier exists and halves the rate.** `certifiedRateMultiplier(true) = 0.5`, used by `safetyHazardRate` and `applyCertifiedDiscount` (`src/farmbench/engine/safety.ts:5-21`) and by `safetyIncidentRate` (`src/farmbench/engine/safety-system.ts:6-17`).

## What is broken or missing now

- **The certified-rate discount is narrower than the published cert set.** The worker Night roll sets `certified = (worker.certifications ?? []).some(c => ['equipment_training','wps_handler'].includes(c))` (`src/farmbench/engine/labor-system.ts:105-107`). A worker holding only `sprayer_applicator` or only `cdl` gets **no** injury-rate discount, even though `get_safety_status` lists those as required certifications and `evaluateWorkSafety` gates on them. A safety manager who certifies operators for the visible dangerous work is not rewarded on the Night hazard. Finding **WSP-4**.
- **Certification never reduces strain probability.** The ergonomic-strain draw (`src/farmbench/engine/labor-system.ts:109-123`) uses `ergonomicInjuryRate` with no certified discount and no PPE factor; certification only changes `serious` severity (`:108`). **WSP-4.**
- **No tool for safety inspections.** `SAFETY_INSPECTION_INTERVAL_DAYS = 90`, `safetyInspectionDue`, `scheduleSafetyInspection` and `completeSafetyInspection` exist (`src/farmbench/engine/safety.ts:180-296`) but have no dispatcher tool or Night caller — see `stage-1-orientation.md` / WSP-2. The activation code itself says "Full inspection scheduling stays a follow-up" (`src/farmbench/tools/registry-work-order-activation.ts:226-227`).
- **Exam failure is opaque to planning.** `CERT_EXAM_BASE_PASS_PROB` scales by skill/operator floor (`src/farmbench/engine/workforce.ts:457-465`); on failure the fee is charged and the tool returns `CERT_EXAM_FAILED` with no cert (`:466-468`). This is by design, not a defect, but an agent cannot see the pass probability before paying.

## Exact fixes

- In `rollInjury`, derive the discount from the full published set, e.g. `const certified = SAFETY_CERTIFICATIONS.some(c => (worker.certifications ?? []).includes(c))`, or better, scale the rate by the count of held certs via `certifiedRateMultiplier` per cert (`src/farmbench/engine/labor-system.ts:105-107`; import from `src/farmbench/engine/safety.ts`).
- Apply the same certified/PPE discount to `ergonomicInjuryRate`'s draw by multiplying the draw threshold in `rollInjury` (`src/farmbench/engine/labor-system.ts:117`), so protection affects both the traumatic and repetitive-strain paths.
- Publish the exam pass probability in the `manage_workforce certify` tool description (`src/farmbench/tools/registry/workforce.ts:149-170`) so the agent can price a retake.
- Either wire or clearly deprecate the safety-inspection seam (WSP-2 fix in `findings-and-fixes.md`).

**Stage verdict:** exposed, reachable, functional for hire-time certs, exam-earned certs and work-order gating; the rate-discount wiring is incomplete. See WSP-4.
