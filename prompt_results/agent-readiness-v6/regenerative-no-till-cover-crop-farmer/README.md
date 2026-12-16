# Regenerative no-till/cover-crop farmer - v6 readiness audit

Prompt: `prompts/scenario-prompts/22-regenerative-no-till-cover-crop-farmer.md`.

## Recorded setup

- Seed: `22`; ruleset `realism_v1`; opening `standard`; horizon 365 days / 1,460 ticks; livestock detail `individual`.
- Persona: no-till/strip-till, cash crop + companion cover, compost/biochar/mycorrhiza/seed treatment, cover termination for N/residue, harvest and sale. No livestock, bees, processing or greenhouse capital.
- Runtime: **not re-probed** - no dispatcher run, no provider, no test suite.

Evidence classes: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical**.

## Overall verdict

- Technical support: **Partially functional**. The tillage policy, intercrop and amendment seams are live and settle into soil and quality, but plan-variance cost attribution is incomplete (F22-01) and graze-then-terminate banks the full cover N credit (F22-B).
- Economic result: **Not established** - no 365-day run; cover/amendment benefits are partly provisional.

## Documents

| Stage | Document | Verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Fully functional |
| 2 Policy and plan | [stage-2-policy-plan.md](stage-2-policy-plan.md) | Partially functional (F22-01) |
| 3 Inputs and planting | [stage-3-inputs-planting.md](stage-3-inputs-planting.md) | Fully functional |
| 4 Tending | [stage-4-tending.md](stage-4-tending.md) | Fully functional |
| 5 Termination | [stage-5-termination.md](stage-5-termination.md) | Partially functional (F22-B) |
| 6 Harvest and sale | [stage-6-harvest-sale.md](stage-6-harvest-sale.md) | Fully functional |
| 7 Profit and repeatability | [stage-7-profit-repeatability.md](stage-7-profit-repeatability.md) | Technically supported; economics not established |
| - | [findings-and-fixes.md](findings-and-fixes.md) | 2 Medium (F22-01, F22-B) |
| - | [verification.md](verification.md) | Symbols checked and limits |
