# Verification - `insurance_adjuster`

- Seed `farmbench-audit-insurance-adjuster-01`, ruleset `standard`, opening `default home-place farm`, horizon 365 days.
- All `src/farmbench/...ts#symbol` citations in the prompt were resolved against the current tree (file exists; symbol exists, exported or private as noted).
- Anchors: Adjuster service is explicit: `INSURANCE_ADJUSTER_SERVICE` with named adjuster Dale Ringwald, response band 1-7 days, `standingNeutral: true` (`src/farmbench/engine/insurance-engine.ts:71-90`) | Appeal window and restore set: `INSURANCE_APPEAL_POLICY` (`insurance-engine.ts:158-183`) | Tools are registered: expected tools `enroll_insurance`, `report_crop_loss`, `claim_prevented_planting`, `appeal_insurance_denial`, `get_insurance_status` (`insurance-engine.ts:85-88`)
- Runtime not re-probed.
- Not run: `bun test`, the full check chain, a live model provider, or a fixed-seed dispatcher probe. Runtime behavior is marked not re-probed.
