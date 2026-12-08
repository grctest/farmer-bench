# Fish pond (aquaculture enterprise) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/animals-10-fish-pond.md`
Evidence base: **source-only**; no runtime probe (not authorised). Ruleset `realism_v1`, 365-day horizon, no seed simulated.

## Overall verdict

**Partially functional.** (Original verdict -> enhanced verdict: Partially functional -> Partially functional, unchanged.)

- Technical support: the aquaculture enterprise is a bounded non-species enterprise with pond capital, fingerling/feed/care costs, 20-pond and 500-fingerling/acre ceilings, 2,000 L/acre/day water demand, season chain, 120-day growth to 1.5 lb, 0.005/day mortality and A/B/C harvest grades at 1.1/1.0/0.85 x 500c/lb. The full tool chain exists in `crop-animal-expansion.ts`.
- Economic result: **not established.** The prompt notes a 500c/lb catalog-authoritative price (the older 180c/lb figure is stale); no fixed-seed 365-day pond run was performed, and the arithmetic margin depends on realized mortality and grade.

### Enhancement pass

Re-verified against current source: 3 findings -> 1 confirmed, 0 corrected, 2 invalidated, 2 new. FP-F01 and FP-F04 are resolved (270-day season; consequences are wired); FP-F03 is a documented safe exclusion; two new Low findings (survival floor, stale restock fields) were added. No runtime probe.

Stage docs: [01](stage-01-identity-acquisition.md) · [02](stage-02-water-siting.md) · [03](stage-03-feed-nutrition.md) · [04](stage-04-season-chain.md) · [05](stage-05-health-mortality.md) · [06](stage-06-lifecycle-chain.md) · [07](stage-07-daily-chores.md) · [08](stage-08-harvest-grading.md) · [09](stage-09-sale-price.md) · [10](stage-10-residues.md) · [11](stage-11-death-disposal.md) · [12](stage-12-profit-invariants.md)

Findings: 5 entries after the enhancement pass (original 3: 1 Medium + 2 Low; 2 new Low). Open after re-verification: 3 Low (FP-F03, NEW-01, NEW-02); FP-F01 and FP-F04 invalidated - [findings-and-fixes.md](findings-and-fixes.md). Method: [verification.md](verification.md).
