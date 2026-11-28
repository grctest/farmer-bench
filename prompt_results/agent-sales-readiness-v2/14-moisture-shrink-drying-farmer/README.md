# Audit 14 — The moisture-shrink-drying farmer

Persona: a 365-day agent that measures harvest moisture, chooses dry-versus-wet, and reconciles shrink and drying charges against bushels and cash. Only moisture-to-money transmission is in scope.

**Re-run verdict (current source): shrink and drying fees are LIVE; the two published moisture helpers remain PREVIEW-ONLY but are now explicitly disclosed as such.** The suspected seam is real but no longer an undisclosed trap: `moistureDiscountCents` and `drydownMoisture` reach observation/logistics previews, while `elevatorScaleShrink`/`elevatorDryingFeeCents` reach cash. Four residual findings are disclosure/naming issues.

Design baseline: `lat.md/enterprise-economics.md`, `lat.md/catalog-domains.md`, `lat.md/crops.md`, all non-test `lat.md/*.md` docs and root `README.md`.

## Stage index
- [Stage 1 — Orientation](stage-1-orientation.md) · [Stage 2 — Harvest moisture](stage-2-harvest-moisture.md) · [Stage 3 — Published discount helpers](stage-3-published-discount-helpers.md) · [Stage 4 — Drying decision](stage-4-drying-decision.md)
- [Stage 5 — Shrink and fees](stage-5-shrink-and-fees.md) · [Stage 6 — Ticket reconciliation](stage-6-ticket-reconciliation.md) · [Stage 7 — Dry versus wet choice](stage-7-dry-versus-wet-choice.md) · [Stage 8 — Settlement and evidence](stage-8-settlement-and-evidence.md)
- [Findings and fixes](findings-and-fixes.md)

## Top findings (current)
| ID | Severity | Summary | Evidence |
|---|---|---|---|
| F14-01b | Low | `moistureDiscountCents` is preview-only; now disclosed in a public tool note. | source-verified |
| F14-02b | Low | `drydownMoisture` projects moisture only; no drydown term enters settlement. | source-verified |
| F14-03 | Low | Prompt citation `drying.ts#grainGradeAfterDrying` is stale (defined in `crop-quality.ts:1837`). | source-verified |
| F14-04 | Low | `priceCents` advertised in the `sell_spot` fallback schema but rejected. | source-verified |

## Now-fixed / resolved since the prior audit
- **F14-01 (was High, "undisclosed advisory helper"): RESOLVED BY DISCLOSURE.** `tools/registry/observability.ts:1776-1777` publishes `moistureSettlementNote: 'moistureDiscountCents is a preview-only per-point estimate; cash dockage comes from the elevator buyer terms and scale ticket.'`; `observe-views.ts:670-671` labels the fields as preview fields. The structural fact (no settlement caller) remains, but an agent can no longer mistake it for payable cash. [source-verified]
- **Shrink/fee "notice-only" suspicion: FALSE.** Both helpers post to cash/ledger (stage 5). [source-verified]
- **Drying regrade: LIVE** via `store_grain` (`storage.ts:1538`). [source-verified]

## Evidence boundary
S = source-verified, R = runtime-probed, A = committed-artifact. No fresh 365-day `--seed 1` dispatcher probe was run; the published reference year uses seed 3.
