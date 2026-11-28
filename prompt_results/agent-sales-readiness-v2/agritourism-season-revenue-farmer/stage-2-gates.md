# Stage 2 — Gates

**Stage verdict: works.** **Evidence: source-verified.**

Intent: `lat.md/enterprise-economics.md#Upkeep, insurance, and lending`.

- Probe command: `bun src/farmbench/cli.ts run --seed 1` with (a) out-of-season date, (b) 21 heads without policy, (c) good in-season case; fixed seed 1.
- Observed ledger delta: no fresh probe (Bun absent). Source returns `OUT_OF_SEASON` (`:437-442`), `INSURANCE_REQUIRED` with `enablingTool` (`:443-450`), and `CAPACITY_EXCEEDED` (`:430-436,468-484`) before any posting.
- Source symbols inspected: `engine/diversified-enterprises.ts#hostAgritourism` (`:422-530`), `programs.ts#nonCropCoverageForAgritourism`, `engine/diversified-enterprises.ts#MAX_AGRITOURISM_HEADS_PER_DAY` / `#MAX_AGRITOURISM_OWNER_HOURS_PER_DAY`.

Gates are real refusals, not notices. Missed duties are observable via the failure result codes.
