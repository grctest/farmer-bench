# Stage 5 -- Stewardship

Refuge, cleanout, stewardship audit and seed-SKU gates across ordering and planting.

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime: not re-probed.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | pass | `apply_lime`/`file_specialty_document`/`record_isolation`/`relicense_seed` registered |
| Reachable | pass | `M/A/E` |
| Executed | pass | `seedSkuGateMet`, `stewardshipAudit`, `cleanoutHoursRequired` live callers |
| Effective | partial | order-side refuge trusts caller attestations; planting side enforces strict |
| Observable/recoverable | pass | `REFUGE_SHORTFALL`/`REFUGE_REQUIRED` with `enablingTool` |
| Settled/durable | pass | notice + planting block |
| Repeatable/economical | not verified | no run |

## Trace

- Tool/action: `order_input`, `plant_field`, `file_specialty_document`, `record_isolation`,
  `relicense_seed`.
- Engine: `refugeComplianceMet` (`src/farmbench/engine/specialty-contracts.ts:416`),
  `REFUGE_REQUIRED_PCT = 0.2` (`:413`), `cleanoutHoursRequired` (`:246`),
  `stewardshipAudit` (`:401`), `seedSkuGateMet` (`:638`).
- Registration: `specialtyMarketToolEntries` (`src/farmbench/tools/registry/markets-specialty.ts`),
  `relicenseSeedLot` (`src/farmbench/engine/input-market.ts`).
- Planting gate: strict when `refugePolicy === 'strict'` or a signed requirement exists
  (`registry-work-order-planting.ts:1519`-`:1561`).
- Order gate: caller-attested only (see stage 3 / VS-02).
- Persisted state: `refugeComplianceMet`, `cleanoutHoursRequired`, `stewardshipAudit`,
  `seedSkuGateMet` surfaces.
- Source symbol: `src/farmbench/engine/specialty-contracts.ts#refugeComplianceMet`,
  `#stewardshipAudit`, `#seedSkuGateMet`.
- Evidence class: **source-verified**.

## Findings at this stage

- VS-03 (Medium): gate asymmetry -- `order_input` reports but does not enforce refuge, while
  `plant_field` blocks. An agent can spend cash on non-compliant seed and only discover the
  block at planting. The planting-side block is real (`:1535`), so this is friction/economic
  exposure, not a compliance bypass. See findings-and-fixes.md.
