# Verification log — spray-resistance treadmill farmer

Seed `1`, provider-free. Runtime probes ran on `/home/opencode/farmprobe` (byte-copy of workspace source/dependencies; live mount intermittently EIO). No workspace file was changed.

Runtime-probed (R):
- Engine helper probe: `PRODUCT_MODE` keys = `herbicide-broadleaf, herbicide-grass, insecticide-generic, fungicide-generic, fungicide-blight`; `RESISTANCE_SAME_MODE_TRIP = 2`; `resistanceFactorAfterSpray(0,{sameModeStreak:1,...}) = 0`, `sameModeStreak:3 → 0.2`; `BLOCKING_LABEL_REASONS = [PHI, REI, PLANT_BACK, BUFFER, CROP_UNLABELED]`; `COMMUNITY_COMPLAINT_KINDS` includes `crop_damage`.
- Hygiene constants: `CLEANOUT_COST_CENTS 4,000`, `CLEANOUT_LABOUR_HOURS 0.5`, `CLEANOUT_WATER_LITRES 200`, `RINSATE_DISPOSAL_COST_CENTS 1,500`, `ILLEGAL_RINSATE_FINE_CENTS 25,000`, `RINSATE_DETECTION_PROBABILITY 0.25`, `MAX_RINSATE_RECORDS 12`. No multi-disposal sequence was executed; the expected-cost figure is arithmetic on these constants.
- `assessWorkWindow(opening state, true)` → spray/harvest/outdoor all `open`, `code:'OK'`, `enablingTool:'manage_work_windows'`.
- `resolveOwnerExposure` call-site and resistance call-site verification was source-only (grep over copied `src/`).

Source-verified (S): `lat.md` precision-agronomy/compliance-trade/crop-operations/environmental-systems/community-welfare/tool-domains/scheduler docs; `engine/pests.ts`, `engine/application-constraints.ts`, `engine/sprayer-hygiene.ts`, `engine/crop-operations.ts`, `engine/crop-interventions.ts`, `engine/community.ts`, `engine/safety.ts`, `engine/safety-system.ts`, `engine/labour-compliance.ts`, `engine/owner-exposure.ts`, `engine/agronomy.ts`, `tools/registry-work-orders.ts`, `tools/work-order-label-checks.ts`, `tools/registry/sprayer-hygiene.ts`, `tools/registry/compliance.ts`, `runner/dispatcher.ts`.

Not run: a 365-day treadmill-vs-no-spray yield/profit comparison, a seeded injury-roll comparison, and `lat check` (CLI unavailable / mount EIO). These are explicitly not claimed as runtime evidence.
