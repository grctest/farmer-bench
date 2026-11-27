# Audit 14 — The moisture-shrink-drying farmer

Persona: a fixed-seed (`--seed 1`) 365-day agent that measures harvest moisture, chooses dry-versus-wet, and reconciles shrink and drying charges against bushels and cash. Only moisture-to-money transmission is in scope.

**Verdict: shrink and drying fees are LIVE; the two published moisture helpers are PREVIEW-ONLY.** The suspected seam is confirmed: `moistureDiscountCents` and `drydownMoisture` reach observation, not settlement, while `elevatorScaleShrink`/`elevatorDryingFeeCents` reach cash.

Design baseline: `lat.md/enterprise-economics.md`, `lat.md/catalog-domains.md`, `lat.md/crops.md`, all non-test `lat.md/*.md` docs and root `README.md`.

## Stage index
- [Stage 1 — Orientation](stage-1-orientation.md) · [Stage 2 — Harvest moisture](stage-2-harvest-moisture.md) · [Stage 3 — Published discount helpers](stage-3-published-discount-helpers.md) · [Stage 4 — Drying decision](stage-4-drying-decision.md)
- [Stage 5 — Shrink and fees](stage-5-shrink-and-fees.md) · [Stage 6 — Ticket reconciliation](stage-6-ticket-reconciliation.md) · [Stage 7 — Dry versus wet choice](stage-7-dry-versus-wet-choice.md) · [Stage 8 — Settlement and evidence](stage-8-settlement-and-evidence.md)
- [Findings and fixes](findings-and-fixes.md)

## Top findings
| ID | Severity | Summary |
|---|---|---|
| F14-01 | High | `moistureDiscountCents` has no settlement caller; cash uses buyer-term per-point dockage instead. |
| F14-02 | Medium | `drydownMoisture` is a preview projection only; no drydown term enters a settlement calculation. |
| F14-03 | Medium | Prompt/doc citation `drying.ts#grainGradeAfterDrying` is stale: definition lives in `crop-quality.ts:1836`. |
| F14-04 | Low | `priceCents` is advertised by the `sell_spot` fallback schema but rejected at invoke time. |

