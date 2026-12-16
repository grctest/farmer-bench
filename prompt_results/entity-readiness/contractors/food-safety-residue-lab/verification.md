# Verification - `food_safety_residue_lab`

- Seed `farmbench-audit-food-safety-residue-lab-01`, ruleset `standard`, opening `default home-place farm`, horizon 365 days.
- All `src/farmbench/...ts#symbol` citations in the prompt were resolved against the current tree (file exists; symbol exists, exported or private as noted).
- Anchors: Lab tool registered: `foodSafetyResidueLabToolEntries` (`src/farmbench/tools/registry/food-safety-residue-lab.ts:361`) | Traceability gate shared: `lotConsumptionBlock`/shared outlet gates (`src/farmbench/engine/food-safety.ts`; `lat.md/community-welfare.md`) | Withdrawal windows are engine state: antibiotic withdrawal in the livestock/food-safety path (`src/farmbench/engine/livestock-health.ts`)
- Runtime not re-probed.
- Not run: `bun test`, the full check chain, a live model provider, or a fixed-seed dispatcher probe. Runtime behavior is marked not re-probed.
