# Stage 1 — Orientation

**Works (source-verified + runtime-probed).** `get_malting_n_guidance` and `get_specialty_terms` are dispatcher-reachable; at seed 1 `get_specialty_terms` listed `malting_barley` among 13 programmes. Quality is observable through the harvest report/quality slice (`src/farmbench/engine/crop-quality.ts:1561`; `lat.md/crops.md#Crop quality and rotation memory`), and `maltingContractClaimStatus` (`specialty-contracts.ts:423`) returns a readable gate reason before the claim.

**Broken / missing (finding F-01, MEDIUM).** The observation opportunity slice resolves a grade-only malting lot to programme `malting_barley` (`lot.grade === 'malting'`) but passes the *unset* `lot.programmeId` to `specialtyProgrammePremiumCentsPerBu` (`src/farmbench/engine/observe-views.ts:943-958`). That helper returns 0 for an undefined programme (`specialty-contracts.ts:983-987`), so the agent sees `premiumCentsPerBu: 0` even though settlement pays the 150c premium. The agent cannot compare contract vs feed value from observation.

**Fix.** When the resolved programme is `malting_barley`, derive the premium from `MALTING_PREMIUM_CENTS_PER_BU` (or the `malting_barley` terms row) instead of calling the helper with `undefined`.

Grounding: `lat.md/crops.md#Crop quality and rotation memory`, `lat.md/marketing-channels.md#Specialty contracts`, `lat.md/catalog-domains.md`.
