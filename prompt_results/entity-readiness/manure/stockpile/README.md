# Manure stockpile (`stockpile`) entity audit

Source-first audit of the `stockpile` manure-storage facility in FarmBench,
following `prompts/plan-prompt/manure-03-manure-stockpile.md`. No source, test,
catalog, config or `lat.md` file was modified.

## Fixed evidence setup

- Seed: 42
- Ruleset: current ruleset in `src/farmbench`
- Opening scenario: "standard diversified farm" (`configId: 'standard'`)
- Horizon: 365 days
- Runtime: **not re-probed**. No harness, `bun test`, model provider or
  dispatcher probe was run. All claims are source-derived unless labelled
  otherwise.

## Overall verdict

**Partially functional** (technical support). Original verdict -> enhanced verdict:
**Partially functional -> Partially functional** (unchanged; no defect found in the
enhancement pass changes the technical-support level).

`stockpile` is a real, priced, mass-balanced storage kind: it is the cheapest
capacity (0.4 ¢/kg) with the smallest overflow fine (8,000 ¢), the Night fill
path is live, the mass-conservation invariant is enforced, and hauling /
composting / land return all move real mass and post real ledger entries. The
full 365-day loop is held back by the shared compost-path defects, an
unreachable freeboard alert, a decorative `manure_storage` waste duty, a latent
MMP-filing invariant fault, and the absence of any spreading cost or spreader
capacity gate.

- Technical result: **partially functional**.
- Economic result: **not established**. Source arithmetic shows the stockpile is
  cheap to register relative to pit/lagoon, but no fixed-seed 365-day run was
  executed, so entity profitability is unproven.

## Documents

- [stage-01-identity-registration.md](stage-01-identity-registration.md)
- [stage-02-daily-generation-storage.md](stage-02-daily-generation-storage.md)
- [stage-03-hauling-composting-land-return.md](stage-03-hauling-composting-land-return.md)
- [stage-04-compliance-deadlines.md](stage-04-compliance-deadlines.md)
- [stage-05-application-gates-setbacks.md](stage-05-application-gates-setbacks.md)
- [stage-06-live-path-vs-advisory.md](stage-06-live-path-vs-advisory.md)
- [stage-07-observation-alerts.md](stage-07-observation-alerts.md)
- [stage-08-failure-modes-recovery.md](stage-08-failure-modes-recovery.md)
- [stage-09-profit-invariants-repeatability.md](stage-09-profit-invariants-repeatability.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Finding counts

| Severity | Count |
| --- | --- |
| Critical | 0 |
| High | 1 |
| Medium | 6 |
| Low | 4 |

See [findings-and-fixes.md](findings-and-fixes.md) for ids and fixes. The MMP
filing invariant fault is owned by the management-plan audit (MP-01, Critical);
here it is recorded as a medium cross-entity risk because registering storage
capacity usually keeps `animalUnitCapacity` above the threshold.

## Enhancement pass

Re-verified against current `src/farmbench` (read/grep/glob only; runtime not
re-probed). Original findings: 11 -> **9 confirmed, 1 corrected, 0 invalidated,
0 new**; SP-09 is retained with its provider-schema half unresolved because
`tools/input-schema-fallbacks.json` is not readable with the audit's read-only
toolset. Cross-report collisions: SP-05 = WD-04 (waste-duty audit), SP-07 = MP-01
(management-plan audit), SP-01 shares the `applyFinishedCompost` fix with the
compost-windrow audit. Details in
[findings-and-fixes.md](findings-and-fixes.md) and
[verification.md](verification.md).
