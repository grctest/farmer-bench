# Small-ruminant sheep/lamb farmer - v6 readiness audit

Prompt: `prompts/scenario-prompts/12-small-ruminant-sheep-lamb-farmer.md`.

## Recorded setup

- Seed: `12`; ruleset `realism_v1`; opening `standard`; horizon 365 days / 1,460 ticks; livestock detail `individual` (the only default).
- Persona: sheep (plus one guardian-dog herd), pasture, shearing, hoof/parasite care, predator control; sells wool, lamb and culls; no cow/pig/bee/crop-for-sale enterprise except forage.
- Runtime: **not re-probed** - no dispatcher run, no provider, no test suite.

Evidence classes: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical**.

## Overall verdict

- Technical support: **Fully functional** on the traced seams (every stage has a registered tool, a live handler and a Night/daily caller; the two prior findings F12-01/F12-02 are not reproduced).
- Economic result: **Not established** - a source-only audit cannot show the sheep enterprise is profitable over 365 days on a fixed seed.

## Documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional |
| 2 Acquisition | [stage-2-acquisition.md](stage-2-acquisition.md) | Fully functional |
| 3 Registration and chores | [stage-3-registration-and-chores.md](stage-3-registration-and-chores.md) | Fully functional |
| 4 Routine procedures | [stage-4-routine-procedures.md](stage-4-routine-procedures.md) | Fully functional |
| 5 Health and shearing | [stage-5-health-and-shearing.md](stage-5-health-and-shearing.md) | Fully functional |
| 6 Predation/pasture | [stage-6-predation-pasture.md](stage-6-predation-pasture.md) | Fully functional |
| 7 Sale and profit | [stage-7-sale-and-profit.md](stage-7-sale-and-profit.md) | Fully functional technically; economics not established |
| - | [findings-and-fixes.md](findings-and-fixes.md) | No new findings reproduced |
| - | [verification.md](verification.md) | Symbols checked and limits |
