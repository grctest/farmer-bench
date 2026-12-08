# Feed-hazard auditor farmer audit

Scope: the narrow feed-safety screening strategy - flagging dangerous
rations and contaminated feed before health, condition and mortality
compound. Source-first from `src/farmbench`.

## Overall verdict

**Partially functional** -> **Partially functional** (unchanged by the enhancement pass).

- Technical support: refusal on contaminated/copper-toxic lots works
  (`FEED_HAZARD_REFUSED`), `moldRisk` is assay-derived, and the Night
  active-lot downgrade applies wet-holding, damp, spoilage and copper terms.
  But the amount-based `feedHazard` ingredient table does not match catalog
  product ids, `FEED_HAZARD_LOT` has no alert projection, the
  `manage_feed_safety` action is missing from the tool description, and the
  Night downgrade posts no notice unless that unmatched table fires (NEW-01).
- Economic viability: **not established**. No fixed-seed 365-day run was
  executed (runtime not re-probed).

### Enhancement pass

Re-verified all five findings against current source: F1 confirmed
(`livestock-depth.ts:205-252`, `livestock-tick.ts:1416-1419`), F2 confirmed
(`livestock-tick.ts:1440-1441`), F3 confirmed (`FEED_HAZARD_LOT` only in
`livestock-depth.ts`), F4 confirmed (`livestock.ts:91` omits the action), F5
confirmed (`livestock-health.ts:257-271`). One new Medium finding (NEW-01).

Counts: 5 confirmed / 0 corrected / 0 invalidated / 1 new.

## Evidence and setup

Seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days; runtime **not re-probed**.

## Stage documents

| Stage | Document | Result |
| --- | --- | --- |
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partially functional |
| 2 Triggering | [stage-2-triggering.md](stage-2-triggering.md) | Partially functional |
| 3 Health cuts | [stage-3-health-cuts.md](stage-3-health-cuts.md) | Functional |
| 4 Condition and mortality | [stage-4-condition-and-mortality.md](stage-4-condition-and-mortality.md) | Functional |
| 5 Quarantine and replacement | [stage-5-quarantine-and-replacement.md](stage-5-quarantine-and-replacement.md) | Partially functional |
| 6 Mycotoxin path | [stage-6-mycotoxin-path.md](stage-6-mycotoxin-path.md) | Functional |
| 7 Profit and repeatability | [stage-7-profit-and-repeatability.md](stage-7-profit-and-repeatability.md) | Not verifiable (economic) |

Findings: [findings-and-fixes.md](findings-and-fixes.md).
Verification: [verification.md](verification.md).
