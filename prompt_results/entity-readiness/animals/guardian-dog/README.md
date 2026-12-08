# Guardian dog (`guardian_dog`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/animals-08-guardian-dog.md`
Evidence base: **source-only**; no runtime probe (not authorised). Ruleset `realism_v1`, 365-day horizon, no seed simulated.

## Overall verdict

**Partially functional.** (Original verdict -> enhanced verdict: Partially functional -> Partially functional, unchanged.)

- Technical support: 4-dog limit with a specific buy-side code, no ration/growth/reproduction entries by design, walk stamp and health/head factors feeding a real predation-risk reduction, assignment gate that rejects dead/sick dogs, no product mapping, manure accounting. The predation seam is real, not a notice.
- Economic result: **not established.** No fixed-seed zero-dog vs dog comparison was run; the 40,000c/head cost against avoided losses cannot be settled from source.

### Enhancement pass

Re-verified against current source: 3 findings -> 1 confirmed, 1 corrected, 1 invalidated, 2 new. GD-F02 is corrected (a dog sale settles OK at 0c/head, not a specific rejection) and GD-F03 is resolved (calibrated baseline exists). Two new findings: the walk needs the dog's own registered predation seam (Medium), and `walk_guardian_dogs` is outside `CARE_TASK_SPECS` (Low). No runtime probe.

Stage docs: [01](stage-01-identity-acquisition.md) · [02](stage-02-housing-siting.md) · [03](stage-03-ration-nutrition.md) · [04](stage-04-weather-thermal.md) · [05](stage-05-health-biosecurity.md) · [06](stage-06-lifecycle-none.md) · [07](stage-07-daily-chores.md) · [08](stage-08-products-none.md) · [09](stage-09-sale-cull.md) · [10](stage-10-manure-byproducts.md) · [11](stage-11-death-disposal.md) · [12](stage-12-profit-predation-seam.md)

Findings: 5 entries after the enhancement pass (original 3 Low; 2 new: 1 Medium + 1 Low). Open after re-verification: 1 Medium + 3 Low; GD-F03 invalidated - [findings-and-fixes.md](findings-and-fixes.md). Method: [verification.md](verification.md).
