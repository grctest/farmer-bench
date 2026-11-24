# Stage 7 — Outcome

**Current state: solvent and profitable at benchmark; persona-specific proof still missing.**

The reference year is now 2/3 profitable — seed 1 `profitable: false` (−478,835¢), seeds 2–3 `profitable: true` (+945,707 / +1,469,650¢; `docs/reference/scripted-year-baseline.json:16-44`). `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` only sets the published-flag threshold; `scripts/check-reference-year.ts:40-55` fails closed when a flag disagrees with recomputed profit, so an honestly flagged unprofitable seed 1 is allowed. `lat.md/validity-evidence.md` records this with bidirectional checks. v3 RF-20 is therefore only PARTIAL, not FIXED. Result codes for claims/programs are reachable and classified as `rejected` where appropriate.

**Still open:** the `risk_first_insurance` driver is a `get_insurance_status`-only coverage probe (`src/farmbench/runner/lifecycle-drivers.ts:652-660`) and `PERSONA_IDS` (`src/farmbench/runner/personas.ts:23-33`) has no risk persona, so there is no regression test that actually enrolls, files, claims and settles a risk-first season (RF-7). Caveat: the profitable baseline is the whole-farm scripted driver, not a risk-first band. Source/artifact-verified, runtime not re-probed.
