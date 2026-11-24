# Stage 2 — Prevention (v4)

**Works.** `manage_predation` registers herds, installs priced controls, sets disposal method and runs paid hygiene rounds with real ledger postings (`tools/registry/predation.ts`, `engine/predation.ts`); `husbandry_task task=vaccinate` writes a real vaccination record and charges 5,000 cents with a cold-chain efficacy roll (`tools/registry/animal-care.ts:685-799`). `task`/`pathogen` are provider-expressible.

**Still broken.** BIOS-7: coverage is `min(1, vaccinations.length * 0.25)` with no pathogen or expiry check (`engine/livestock-disease.ts:56-66`) even though expiry is recorded (`:88-107`). BIOS-9: `manage_livestock action=vaccinate` remains a dead action (`tools/livestock/livestock.ts:17`). Source-verified, runtime not re-probed.
