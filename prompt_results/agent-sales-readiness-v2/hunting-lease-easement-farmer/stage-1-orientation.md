# Stage 1 — Orientation

**Stage verdict: works.** **Evidence: source-verified.**

Intent: `lat.md/land-water.md#Reconsidered land enterprises`.

- Probe command: `bun src/farmbench/cli.ts run --seed 1`; fixed seed 1.
- Observed ledger delta: none obtained (Bun absent); no committed land-enterprise artifact (F-04).
- Source symbols inspected: `engine/land-enterprises.ts#LAND_ENTERPRISES` (`:33-50`), `#publishedLandEnterpriseBands` (`:53-70`), `tools/registry/land-enterprises.ts#landEnterpriseToolEntries` (`:19`).

The two bands (6,500c/acre easement due day 120; 2,500c/acre lease due day 90), committed acres, duty days, clawback share and `restrictsCropping` are disclosed before enrollment.
