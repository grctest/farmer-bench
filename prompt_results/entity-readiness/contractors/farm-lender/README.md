# Farm lender (`farm_lender`) - individual-entity readiness audit

Prompt: `prompts/plan-prompt/contractors-17-farm-lender.md`
Evidence base: **source-only**; no runtime probe. Ruleset `realism_v1`, 365-day horizon.

## Overall verdict

**Fully functional technically; economic result not established.**

The prompt is right that `lenders.json` is a stub with no named lender and the real behaviour lives in `src/farmbench/engine/lender.ts`. Verified constants:

- `REVIEW_WINDOW_OPEN_DAY = 1`, `REVIEW_WINDOW_CLOSE_DAY = 30`
- `OPERATING_LINE_DUE_DAY = 275` (rollover requires a filed package; refusal otherwise)

The advice source is separately published: `PUBLISHED_ADVICE_SOURCES` has `farm_lender` = 0.72 accuracy, 0.15 bias, 0c, 2-day lag, 0.5 owner-hours, no declared sale conflict (`src/farmbench/engine/info-network.ts`).

## Stage matrix

| # | Stage | Verdict | Evidence |
|---|---|---|---|
| 1 | Counterparty identity | Fully functional | no named person; `lender.ts` owns behaviour; advice-source row is the public face |
| 2 | Review window | Fully functional | days 1-30 |
| 3 | Operating line due | Fully functional | day 275, rollover gated on a filed package |
| 4 | Credit/covenant gates | Fully functional | borrowing base, lien, covenant markers (`credit.ts`, `lender.ts#lienSaleGuard`) |
| 5 | Advice quality | Fully functional | 0.72 accuracy / 0.15 bias - the most biased cash-free source after the dealer |
| 6 | No caller override | Fully functional | credit decisions derive from persisted state |
| 7 | Observation | Fully functional | obligations/status through the finance tools |
| 8 | Profit/invariants | Not established | borrowing cost vs liquidity benefit needs a run |

## Findings

No material finding. The lender's advice is deliberately mediocre and biased toward borrowing; its mechanical credit role is engine-owned.
Method: [verification.md](verification.md).
