# Stage 8 — Evidence and settlement

Question: does a fixed-seed 365-day year show one effect and one wear charge per Night in settled state?

## Probe [runtime-probed]

`bun run farmbench run --seed 1` → 1460 steps, `navCents: 12083605`, hash `26d5020f7abf0caa62da1f36b2cfd9dcd1f8d08f30ae40147633cbe1999dcdbf`. The no-op driver (`README.md#Development`) advances phases but installs no automation assets and creates no rules, so this season contains zero asset effects and zero wear charges. The once-per-Night evidence comes from the focused `state2.ts` probe, not from the 365-day run.

## Verdict

- **Proven by probe:** one effect evaluation and one wear charge per asset per Night with two rules bound (`state2.ts`); power refusal stops the effect (`state.ts`); service restores condition (`state.ts`).
- **Not proven:** a full seeded season with purchased, serviced assets applying effects each Night. No tool-driven probe in this audit bought an asset or advanced 365 Nights with it, so no such claim is made.
- **Settlement linkage [source-verified]:** installed assets are priced in `src/farmbench/engine/scoring.ts:223` via `AUTOMATION_ASSET_PROFILES`; security cameras feed theft deterrence (`farm-security.ts#installedSecurityCameras` → `theftDeterrenceFactor` → `finance/transfers-night.ts#theftNight`); generators install transfer through `power-system.ts#installGenerator`. The effect/wear events themselves are not posted as ledger entries — wear is a condition change priced only at scoring/resale.

## Fix

Add a scripted `--seed 1` driver segment that buys one automation asset, sets its rule, advances several Nights and asserts: (a) condition decrements once per Night, (b) cutting power halts both effect and wear, (c) `get_automation_status` reports the reason. Include a per-Night effect/wear count in the run result for settlement evidence.
