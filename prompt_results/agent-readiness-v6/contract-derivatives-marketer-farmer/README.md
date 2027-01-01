# Contract and derivatives marketer — agent-readiness audit

Static, source-first audit of `prompts/scenario-prompts/35-contract-derivatives-marketer-farmer.md` against the current tree on **2026-12-29**. No fixed-seed public-dispatcher probe was authorised or run.

## Overall verdict

**Fully functional at the source-verified level (runtime not re-probed).**

- **Technical support:** the core contract/option loop is wired end to end through the public registry (54/54 source anchors present and all five marketing registry groups provider-visible). The original audit's blocking defects — the **Critical** forward-contract moisture-rejection invariant overflow (F-01), the **High** unreachable buyer-default/collection/appeal path (F-02), and the **Medium** physical-hedge and option margin-call funding gaps (F-03, F-04) — are now implemented at the root cause, together with F-05 through F-10. See the "Implementation status" section in [findings-and-fixes.md](findings-and-fixes.md) and the regression file `tests/unit/v6-contract-derivatives-marketer.test.ts`.
- **Economic result:** **not verified**. No fixed-seed 365-day season was run, so no persona profitability claim is made. The source shows the intended economic levers exist (engine forward premium `FORWARD_PREMIUM_BPS=450`, bounded basis/floor, published fee bands, shortfall buyback, roll/cancel fees, option premium/margin, durable NAV buckets); whether they produce a profitable season for this persona remains unproven.
- **Run identity for this report:** horizon = 365-day / 1,460-tick season; `seed`, `rulesetId`, and opening scenario = **not exercised** (source-only evidence). Every material claim below is labelled `source-verified`; no `runtime-probed`, `committed-artifact`, or `historical` claim is used to establish current status.

## Stage verdicts

*Original audit snapshot (pre-remediation). The defects recorded in stages 3–6 are implemented and verified in [findings-and-fixes.md](findings-and-fixes.md#implementation-status).*

| # | Stage | Verdict | Evidence class |
|---|---|---|---|
| 1 | Orientation | Source-supported; minor gaps | `source-verified` |
| 2 | Locking price | Source-supported at signing | `source-verified` |
| 3 | Living with contracts | Defect (Medium) | `source-verified` |
| 4 | Collection | Defect (High) | `source-verified` |
| 5 | Options hedge | Defect (Medium ×2) | `source-verified` |
| 6 | Plans and forecasts | Defect (Low) | `source-verified` |
| 7 | Profit | Not verifiable (source-supported mechanics) | `source-verified` |

## Findings at a glance

| ID | Severity | Summary |
|---|---|---|
| F-01 | Critical | `settleDueForwardContracts` adds whole-lot `moistureRejectedQuantity` without capping to the remaining contract quantity; a wet lot larger than the contract breaks the forward-contract invariant and throws during the tick. |
| F-02 | High | No public workflow writes `buyer_default:<contractId>`; the buyer-default haircut, delayed collection and `appeal_contract_default` recovery path are unreachable from the tool surface. |
| F-03 | Medium | The advertised "options as pure physical hedge" constraint is not enforced at open or settlement (V35-02 remains open). |
| F-04 | Medium | Night `postOptionMarginCalls` debits cash unconditionally with no funding gate, cure window or liquidation path. |
| F-05 | Medium | `roll_forward_contract` can roll a `deferred_pay` contract into an invariant-invalid payment/delivery ordering; the rejection is an opaque `INVARIANT_VIOLATION`. |
| F-06 | Low | `FORECAST_SUBMISSION_LIMIT` is 400 in source while the doc says 500; count-based forecast IDs collide once the limit is reached on one day. |
| F-07 | Low | Published deferred-pay storage fee band (`deferredPayStorageFeeCents`) has no live caller. |
| F-08 | Low | `open_option` ignores the catalog `contract_size`; quantity is per-unit and unbounded. |
| F-09 | Low | `sign_marketing_contract` schema advertises `priceCentsPerBu` but the handler silently ignores it without `ignoredArgs`. |
| F-10 | Low | `get_profit_levers` exposes a futures hedge lever but no options hedge lever. |

## Report contents

- [verification.md](verification.md) — anchor, schema and evidence verification
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact fixes and regressions
- [stage-1-orientation.md](stage-1-orientation.md)
- [stage-2-locking-price.md](stage-2-locking-price.md)
- [stage-3-living-with-contracts.md](stage-3-living-with-contracts.md)
- [stage-4-collection.md](stage-4-collection.md)
- [stage-5-options-hedge.md](stage-5-options-hedge.md)
- [stage-6-plans-and-forecasts.md](stage-6-plans-and-forecasts.md)
- [stage-7-profit.md](stage-7-profit.md)

## Method

- Source-first: read `lat.md/*.md` (excluding `lat.md/tests/**` and `lat.md/.cache/**`), root `README.md` and `CHANGELOG.md`; ignored `plans/` and `deferred/`.
- Traced `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night caller → observation → ledger/NAV → invariants.
- Enumerated the exported provider schemas for the 17 stage tools with a read-only registry import (no dispatcher call, no model provider, no `bun test`).
- Evidence classes: `source-verified` only in this pass. The prior implementation notes and any earlier audit IDs are treated as historical hints, not proof.

