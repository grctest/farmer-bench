# Dairy cow (`dairy_cow`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/animals-07-dairy-cow.md`
Evidence base: **source-only**; no runtime probe (not authorised). Ruleset `realism_v1`, 365-day horizon, no seed simulated.

## Overall verdict

**Partially functional.** (Original verdict -> enhanced verdict: Partially functional -> Partially functional, unchanged.)

- Technical support: 6-40 herd at 200,000c/head, parlor/tank machinery gates, ten-component milk pricing (fat/protein/SCC), Wood lactation curve, dry-off, mastitis probability by milking frequency, HPAI 14-day milk hold, calf and cull products, manure are present and mostly live.
- Economic result: **not established.** Milk and component prices are provisional; no fixed-seed run.

### Enhancement pass

Re-verified against current source: 6 findings -> 3 confirmed, 1 corrected, 2 invalidated, 0 new. DC-01 (dry-off 245 vs alert 305) and DC-F02 (calving resets the age clock) remain real; DC-F04 (`headWeightedTankTempC`) and DC-F06 (`sire-dairy-001`) are resolved; DC-F03's "symbol does not exist" claim is corrected (it is the tick system). No runtime probe.

Stage docs: [01](stage-01-identity-acquisition.md) · [02](stage-02-housing-siting.md) · [03](stage-03-ration-nutrition.md) · [04](stage-04-weather-thermal.md) · [05](stage-05-health-biosecurity.md) · [06](stage-06-breeding-lifecycle.md) · [07](stage-07-daily-chores.md) · [08](stage-08-products-grading.md) · [09](stage-09-cull-pricing.md) · [10](stage-10-manure-byproducts.md) · [11](stage-11-death-disposal.md) · [12](stage-12-profit-invariants.md)

Findings: 6 entries (0 Critical, 0 High, 2 Medium, 4 Low). Open after re-verification: 4 (2 Medium, 2 Low); DC-F04 and DC-F06 invalidated - [findings-and-fixes.md](findings-and-fixes.md). Method: [verification.md](verification.md).
