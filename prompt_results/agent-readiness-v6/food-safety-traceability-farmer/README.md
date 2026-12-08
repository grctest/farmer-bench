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

**Partially functional -> Partially functional** (unchanged by the enhancement pass).

- Technical support: residue testing, withdrawal gates, lot-level hold/quarantine and
  finished-good gates exist and are shared across outlets (`sharedOutletLotBlock`,
  `lotGradeHoldQuarantineBlock`). Lineage resolution has a real scoping gap (H-37-1).
- Economic result: **not established.** No 365-day run was authorized; no profitability
  claim is made.

### Enhancement pass

Re-verified against current source: 4 confirmed / 0 corrected / 1 invalidated / 0 new. M-37-C
is invalidated because scheduler completion does call `withAutoRecordedWorkOrders` at
`scheduler.ts:1118` and `recordCompletedWorkOrder` at `scheduler/index.ts:2345`. H-37-1,
M-37-A, M-37-B and L-37-D all still resolve at their cited symbols. Runtime not re-probed.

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

Findings: [findings-and-fixes.md](findings-and-fixes.md) — 1 High, 2 Medium, 1 Low (M-37-C invalidated).
Verification: [verification.md](verification.md).

## Finding summary by severity

- Critical: 0
- High: 1 (H-37-1)
- Medium: 2 (M-37-A, M-37-B; M-37-C invalidated in the enhancement pass)
- Low: 1 (L-37-D)
