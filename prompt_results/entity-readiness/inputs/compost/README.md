# Compost amendment — FarmBench individual-entity audit

Audit of the single input **`compost` (Compost, 4,200¢/acre)** as an end-to-end
operational loop, executed against the current `src/` and `lat.md/` tree on
**2026-12-29**.

## Audit identity

| Field | Value |
|---|---|
| Seed | `compost-audit-2026-12-29` (recorded; not executed) |
| Ruleset | `realism_v1` (default `resolveRunConfig`, spatial zones + grid enabled) |
| Opening scenario | canonical `buildStartingState` — 40-acre `F-001` with opening zones; standard difficulty; full observability |
| Horizon | 365 days / 1,460 ticks (default run horizon) |
| Runtime probe | **not performed** (no operator authorization); all findings are source-verified or committed-artifact |

## Overall verdict: **Partially functional** (original audit, 2026-12-29)

- **Technical support: partially functional (source-verified).** The tool
  surface, catalog identity, purchase/delivery, ledger posting, amendment
  record, per-tick nitrogen credit, invariants and NAV are present and wired.
  Two advertised effects are **not** applied to zoned stands (the default
  `realism_v1` per-zone path), the out-of-window rejection escapes as a harness
  fault, expired records are never pruned and partial inventory is ignored.
- **Economic result: not evidenced.** No fixed-seed dispatcher run was executed
  and no cashflow reconciliation was performed; see
  [stage-08](stage-08-profit-repeatability.md). Compost's yield/quality return
  is therefore unproven for this repository state.

## Current status after implementation (2027-01-01): **functional (technical)**

All nine findings (C-1, H-1, C-2, C-3, C-5, M-2, L-1, L-2, L-3) are now
implemented and verified in the working tree: out-of-window refusals are
registered domain rejections with a recovery tool, zoned stands receive the
compost uptake/water factors and the zone-soil nitrogen credit, expired records
are pruned so the six-record cap clears, the catalog is the single price
authority, partial inventory fuses with cash, the stage window and enabling
tools are disclosed, `MISSING_INVENTORY` is reachable, unmodelled price/rate
keys are refused instead of silently dropped, and on-farm windrow compost is
charged its home-grown cost rather than the retail acre price. See the
Implementation status section of [findings-and-fixes.md](findings-and-fixes.md)
and [verification.md](verification.md) for the commands and evidence.

The economic question from the original audit (payback/profitability over a
fixed-seed 365-day run) is not a code defect and was not runtime-probed here;
the technical loop is complete.

## Findings at a glance

| ID | Severity | Summary |
|---|---|---|
| C-1 | Critical | `OUT_OF_WINDOW` is an unregistered result code → `HARNESS_ERROR` |
| H-1 | High | Zoned-stand quality ignores compost uptake/water factors |
| C-2 | Medium | Expired amendment records are never pruned; the 6-record cap never clears |
| C-3 | Medium | Duplicated price authority (profile vs catalog) and run catalog not passed |
| C-5 | Medium | Partial compost inventory is ignored; full cash is charged anyway |
| M-2 | Medium | Allowed application stages (window) are never disclosed to the agent |
| L-1 | Low | `MISSING_INVENTORY` is unregistered (currently unreachable) |
| L-2 | Low | Caller-supplied price/rate/quantity keys are accepted and dropped without `ignoredArgs` |
| L-3 | Low | On-farm windrow compost is billed at the 4,200¢/ac retail price |

Full detail and fixes: [findings-and-fixes.md](findings-and-fixes.md).

## Report contents

- [verification.md](verification.md) — anchor, symbol and schema checks
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings, fixes, regressions
- [stage-01-identity-catalog.md](stage-01-identity-catalog.md)
- [stage-02-purchase-inventory.md](stage-02-purchase-inventory.md)
- [stage-03-application-mechanics.md](stage-03-application-mechanics.md)
- [stage-04-best-worst-use.md](stage-04-best-worst-use.md)
- [stage-05-enterprise-interaction.md](stage-05-enterprise-interaction.md)
- [stage-06-observation-alerts.md](stage-06-observation-alerts.md)
- [stage-07-failure-recovery.md](stage-07-failure-recovery.md)
- [stage-08-profit-repeatability.md](stage-08-profit-repeatability.md)

## Method and evidence classes

- **source-verified** — read directly from the current tree during this audit.
- **committed-artifact** — a committed test or fixture inspected this pass.
- **runtime-probed** — none in this pass.
- **historical** — prior audit notes or dated artifacts.

Static registry introspection (dumping `exportToolSchemas()` and
`findTool(...).validationInputSchema` without invoking any dispatcher path) was
used only to read the exact exported schema and is recorded as source-verified.

