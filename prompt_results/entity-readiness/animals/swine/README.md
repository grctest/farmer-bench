# Swine (`swine`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/animals-06-swine.md`
Evidence base: **source-only**; no runtime probe (not authorised). Ruleset `realism_v1`, 365-day horizon, no seed simulated.

## Overall verdict

**Partially functional.** (original verdict -> enhanced verdict: Partially functional -> Partially functional)

- Technical support: 0-100 head with 0-8 sows, 30,000c/head, three distinct swine facilities, four-part ration with the missing-soy penalty, heat intake, reportable ASF/PRRS standstill with 3-mile radius and 30-day trace-back lock, 114-day gestation / 10-piglet litter / 160-day interval, growth 1.5/7/140 kg, pork/piglet products, manure and mortality are present.
- Economic result: **not established.** Pork 75c/lb and piglets 5,000c/head are provisional; no fixed-seed run.

## Enhancement pass

Re-verified every finding against current source: 2 confirmed, 2 corrected (SW-F02, SW-F03), 1 invalidated (SW-F06 - the disposal task and its compounding cost exist). No new findings; SW-F02's rebreeding consequence and SW-F05's unread `sowHead` were folded into those findings. The overall verdict is unchanged. See [findings-and-fixes.md](findings-and-fixes.md).

Stage docs: [01](stage-01-identity-acquisition.md) · [02](stage-02-housing-siting.md) · [03](stage-03-ration-nutrition.md) · [04](stage-04-weather-thermal.md) · [05](stage-05-health-biosecurity.md) · [06](stage-06-breeding-lifecycle.md) · [07](stage-07-daily-chores.md) · [08](stage-08-products-grading.md) · [09](stage-09-cull-pricing.md) · [10](stage-10-manure-byproducts.md) · [11](stage-11-death-disposal.md) · [12](stage-12-profit-invariants.md)

Open findings: 4 active (0 Critical, 0 High, 3 Medium, 1 Low), plus 1 invalidated (SW-F06) - [findings-and-fixes.md](findings-and-fixes.md). Method: [verification.md](verification.md).
