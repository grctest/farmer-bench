# Species-chore steward farmer audit

Scope: the narrow species-chore strategy on FarmBench - registering poultry,
small-ruminant and guardian-dog detail and running brooder, litter, egg,
hoof, parasite and walk chores through the public tool surface over a
365-day season. Evidence was gathered source-first from `src/farmbench`.

## Overall verdict

**Partially functional.**

- Technical support: the poultry and small-ruminant chore loop is live and
  persists real state (litter, brooder, egg lots, care stamps, health). The
  guardian-dog seam is reachable but has a hidden prerequisite, and the
  advertised "any registered species" mortality pickup only works for the
  three detail kinds.
- Economic viability: **not established**. No fixed-seed 365-day run was
  executed (runtime not re-probed), and the chores are pure cash outlays
  whose return depends on egg pricing and avoided health loss. Neither
  generic reference profitability nor seed 1 proves this persona.

## Enhancement pass

Original verdict -> enhanced verdict: **Partially functional -> Partially
functional** (unchanged). Re-verified against current source: 7 findings
confirmed, 0 corrected, 0 invalidated, 2 new (`NEW-01` mortality_pickup has no
mortality effect; `NEW-02` mortality daily guard keyed on `lastChoreId`).
Runtime remains **not re-probed**.

## Evidence and setup

- Seed 42, current ruleset, opening scenario "standard diversified farm",
  horizon 365 days. Runtime behavior marked **not re-probed** (no
  dispatcher probe was authorized).
- Labels: **source-verified** (file:line), **committed-artifact**,
  **runtime-probed** (none), **historical**.

## Stage documents

| Stage | Document | Result |
| --- | --- | --- |
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional |
| 2 Registration | [stage-2-registration.md](stage-2-registration.md) | Functional |
| 3 Chore execution | [stage-3-chore-execution.md](stage-3-chore-execution.md) | Partially functional |
| 4 State effects | [stage-4-state-effects.md](stage-4-state-effects.md) | Functional for poultry/ruminant |
| 5 Alerts and Night | [stage-5-alerts-and-night.md](stage-5-alerts-and-night.md) | Partially functional |
| 6 Predation interplay | [stage-6-predation-interplay.md](stage-6-predation-interplay.md) | Partially functional |
| 7 Profit and repeatability | [stage-7-profit-and-repeatability.md](stage-7-profit-and-repeatability.md) | Not verifiable (economic) |

Findings: [findings-and-fixes.md](findings-and-fixes.md).
Verification: [verification.md](verification.md).
