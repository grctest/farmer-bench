# Stage 5 — Targeted intervention (v4)

**Works.** Beneficials (`release_beneficials`) and wildlife scouting/control (`scout_wildlife`, `install_wildlife_control`) mutate real state. Scout-only fields no longer take unmitigated wildlife damage; the damage factor is driven by an economic threshold/payback decision (`src/farmbench/engine/wildlife.ts:244-283,291-350`), alerts name their enabling tool (`:535`), and a fresh high-pressure observation emits a `crop_damage` complaint (`:392-399,571`), closing PA-6.

**Fixed since v3.** Spray booking now hits `sprayThresholdBlock` (`src/farmbench/tools/registry/field-work.ts:79-150,201`): below-threshold scouting, a cautious crop consult, or resistance ≥ 0.9 refuse the order with an actionable `enablingTool` (PA-9 FIXED). Legal-mirror label cuts `PHI`/`REI`/`PLANT_BACK`/`BUFFER` now block from state (`src/farmbench/tools/work-order-label-checks.ts:226-231`); non-legal cuts remain BOOK-only by documented design (`registry-work-orders.ts:1122`, PA-10 PARTIAL).

**Residual.** `projectResistanceTrajectory` (`src/farmbench/engine/pests.ts:571`) is still uncalled; consultation alerts are still nameless (PA-12 PARTIAL). Source-verified, runtime not re-probed.
