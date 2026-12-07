# Food-safety and traceability farmer audit (agent-readiness v6)

Source-first audit of the saleability-guardian tech tree. Prompt:
`prompts/scenario-prompts/37-food-safety-traceability-farmer.md`.

## Fixed evidence setup

- `seed`: 42
- `rulesetId`: current ruleset
- opening scenario: `standard diversified farm`
- horizon: 365 days
- runtime: **not re-probed** (no dispatcher probe authorized; no `bun test`, check chain,
  model provider, or `lat` CLI in this run)

## Overall verdict

**Partially functional.**

- Technical support: residue testing, withdrawal gates, lot-level hold/quarantine and
  finished-good gates exist and are shared across outlets (`sharedOutletLotBlock`,
  `lotGradeHoldQuarantineBlock`). Lineage resolution has a real scoping gap (H-37-1).
- Economic result: **not established.** No 365-day run was authorized; no profitability
  claim is made.

## Stage index

| Stage | File | Status |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Functional (source) |
| 2 Treatment discipline | [stage-2-treatment.md](stage-2-treatment.md) | Functional (source) |
| 3 Residue testing | [stage-3-residue-testing.md](stage-3-residue-testing.md) | Functional (source) |
| 4 Traceability | [stage-4-traceability.md](stage-4-traceability.md) | Partially functional |
| 5 Sale gates | [stage-5-sale-gates.md](stage-5-sale-gates.md) | Partially functional |
| 6 Evidence | [stage-6-evidence.md](stage-6-evidence.md) | Partially functional |
| 7 Profit | [stage-7-profit.md](stage-7-profit.md) | Not verifiable (economics) |

Findings: [findings-and-fixes.md](findings-and-fixes.md) — 1 High, 3 Medium, 1 Low.
Verification: [verification.md](verification.md).

## Finding summary by severity

- Critical: 0
- High: 1 (H-37-1)
- Medium: 3 (M-37-A, M-37-B, M-37-C)
- Low: 1 (L-37-D)
