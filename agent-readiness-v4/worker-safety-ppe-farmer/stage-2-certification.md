# Stage 2 — Certification (v4)

## Intended behavior

`prompts/46` §3.2 requires safety certificates to gate dangerous assignment and deliver a certified-rate hazard discount, with exam paths reachable.

## Current state

**Works.** `SAFETY_CERTIFICATIONS` is defined in `src/farmbench/engine/safety.ts:55-60`; `manage_workforce action=certify` grants a real seeded certificate and posts an exam fee (`src/farmbench/engine/workforce.ts:402-499`); `get_safety_status` publishes per-worker coverage (`src/farmbench/tools/registry/observe.ts:1152-1185`); the work-order spray certification gate is live (`src/farmbench/tools/registry-work-order-activation.ts:215-250`).

**Broken/missing — WSP-4 still-open.** Worker `rollInjury` recognizes only `equipment_training`/`wps_handler` as certified (`src/farmbench/engine/labor-system.ts:113`), so `sprayer_applicator` and `cdl` earn no Night injury discount despite being published certificates. The ergonomic draw ignores certification entirely (`:116-124`).

## Fix

Derive the certified flag from the full `SAFETY_CERTIFICATIONS` set and apply the certified multiplier to the ergonomic rate. Source-verified, runtime rate probe not re-probed.

## Verdict

Certification is reachable and gates work, but the published certificate list overstates the hazard discount actually applied.
