# 40 - The malting barley settlement farmer

Scope: malting barley settlement - protein, moisture and germination specs
deciding contract versus feed price - traced through the public tool surface
over a 365-day season.

Fixed evidence setup (audit brief): seed 42, current ruleset, opening scenario
"standard diversified farm", horizon 365 days. No dispatcher probe was run;
runtime behaviour is **not re-probed**.

## Overall verdict

**Partially functional.** (original verdict -> enhanced verdict: Partially functional -> Partially functional; re-verification did not change it)

Enhancement pass: 6 original findings re-verified against current source - 5 confirmed, 1 corrected (F40-02 Medium -> Low), 0 invalidated, 1 new (NEW-01 Medium shortfall penalty dropped). Enhanced totals: High 1, Medium 1, Low 5. See findings-and-fixes.md.

- Technical support: **Partial.** Quality is computed from real crop state,
  persisted on the harvest report, degraded in storage, and read by the
  settlement gate. Both the malting premium and the feed discount are posted to
  cash, and caller-supplied spec/price arguments are ignored. The malting
  settlement branch can be selected by a caller `malting: true` flag without any
  signed contract.
- Economic result: **Partial.** An in-spec lot really pays `+150c/bu` over the
  settled quote and an out-of-spec lot really pays `-40c/bu` (a 190c/bu swing),
  but the contract precondition is not enforced.

## Findings summary

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 1 |
| Medium | 1 |
| Low | 4 |

Full detail: [findings-and-fixes.md](findings-and-fixes.md).

## Stage documents

| Stage | Document | Result |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Partial (feed discount not published) |
| 2 Quality | [stage-2-quality.md](stage-2-quality.md) | Functional with caveat |
| 3 Premium constants | [stage-3-premium-constants.md](stage-3-premium-constants.md) | Functional |
| 4 Settlement | [stage-4-settlement.md](stage-4-settlement.md) | Functional; branch selection exploit |
| 5 Claim status | [stage-5-claim-status.md](stage-5-claim-status.md) | Functional |
| 6 Rotation memory | [stage-6-rotation-memory.md](stage-6-rotation-memory.md) | Partial observability |
| 7 Probe | [stage-7-probe.md](stage-7-probe.md) | Not run; source-derived delta |
| 8 Settlement and evidence | [stage-8-settlement-evidence.md](stage-8-settlement-evidence.md) | Partial |

Method, queries and evidence classes: [verification.md](verification.md).

Design references: `lat.md/marketing-channels.md`,
`lat.md/crops.md#Crop quality and rotation memory`,
`lat.md/catalog-domains.md`, root `README.md`.
