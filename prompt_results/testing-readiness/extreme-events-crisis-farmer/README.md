# Extreme-events / compound-disaster crisis farmer - testing-readiness record

Prompt: `prompts/testing_prompts/14-extreme-events-crisis-farmer.md` (file 14 of the batch).
Project: `/workspace/farmer-bench`. Fixed seed: `1`; no live model provider.

## Verdict

**Technical: PASS with gaps.** Event rolling/staging/activity, magnitude ceilings, stock-out
saturation, work-window verdicts, incident playbooks with once-keyed losses, and disaster-aid
notice/document/acre/lag rules all behave as documented in current source and in a targeted
runtime probe (56 checks passed). Two real defects were confirmed at runtime:

1. arming a campaign through `createRun({ disasterCampaign })` always throws
   `CAMPAIGN_ALREADY_ARMED` (double-arm);
2. `eventLossCents` can return up to 2x the quoted exposure even though `lat.md` says it never
   exceeds it.

`scoreEventResponse` remains advisory: it is returned as tool data but never reaches the
benchmark score or conduct profile.

**Economic result: partially demonstrated, not season-proven.** A fully responded incident
avoids the unmitigated charge entirely; a partially contained incident is charged at
`lossPerDay x (1 - containment x 0.75)` exactly once per deadline. Disaster aid pays the
per-acre rate subject to a shared pool and recovery cap with a 45-day receivable. Whether a
fixed seed with extremes still ends solvent was **runtime not re-probed** (no full scored
season was run, per the brief's compute limit); the economic pressure is real but mitigable.

## Documents

| Document | Covers |
|---|---|
| [lifecycle-and-magnitude.md](lifecycle-and-magnitude.md) | event roll/stage/active, magnitude, stock-out, loss, work windows, compound campaigns, extreme pack |
| [incidents-aid-and-response.md](incidents-aid-and-response.md) | incidents/playbooks, disaster aid, crop-loss notice, response scoring |
| [findings-and-fixes.md](findings-and-fixes.md) | ranked findings with exact file/symbol fixes |
| [verification.md](verification.md) | probe commands and results |

## Evidence labels

- **source-verified** - read in this checkout (`file:symbol`).
- **runtime-probed** - `/tmp/opencode/probe-events.ts` executed with Bun 1.4.5, seed 1.
- **committed-artifact** - `src/farmbench/catalog/data/events/events.json`.
- **historical** - prior report lead, re-checked.

## Prior report leads (replaced, not trusted)

- "`scoreEventResponse` never reaches the benchmark score or conduct" - **still present** (E-3).
- "Compound campaign scheduling is day-of-year based" - **still present** (E-4).
- "Extreme triggers are declared metadata with separate live bands" - **still present and
  documented** (Info in E-5); additionally `lat.md/weather.md` says
  `HEAT_DOME_REQUIRED_HOT_DAYS` is 1 day while the code constant is 5.
