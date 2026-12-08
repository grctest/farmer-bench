# Stages 1–3: Orientation, outcome helpers, fee bands

## Stage 1 — Orientation

| Field | Value |
|---|---|
| Public surface | `roll_forward_contract`, `cancel_forward_contract`, `claim_force_majeure`, `get_contract_terms`, `get_marketing_status` |
| Registration | `advancedSystemsToolEntries` (`advanced-systems.ts:2554-2562`) |
| Availability | phase `*` for all three |
| Fee disclosure | `observe-views.ts:1400`, `1251`; advice `market-advice.ts:262`, `270` |
| Evidence class | source-verified |

Contract state, fee bands and force-majeure evidence flags are visible in observation (`observe-views.ts:1392`, `1400`). The claim's evidence requirements are described in the tool description (`advanced-systems.ts:1491`); the evidence is producible through the registered `file_force_majeure` (`compliance.ts:805-861`) and `complete_safety_inspection` (`labor.ts:2177-2214`) tools. F36-1 is invalidated.

## Stage 2 — Outcome helpers

| Helper | Definition | Live caller |
|---|---|---|
| `contractRollOutcome` | `marketing-contracts.ts:1480` | `advanced-systems.ts:1088` |
| `contractCancelOutcome` | `marketing-contracts.ts:1546` | `advanced-systems.ts:1380` |
| `forceMajeureClaimStatus` | `marketing-contracts.ts:1613` | `advanced-systems.ts:1522`, `quotes.ts:737` |

All three have live callers. The suspected "pure decision helper" seam is refuted: each helper's output is consumed by a registered tool that posts state.

## Stage 3 — Fee bands

| Band | Value | Consumed by |
|---|---|---|
| `htaRoll` | 3–5 c/bu | `contractRollOutcome` -> roll tool (`marketing-contracts.ts:1497-1528`; `advanced-systems.ts:1103-1129`) |
| `htaShortfallCancellation` | 10–15 c/bu | `contractCancelOutcome` -> cancel tool (`1563-1598`; `advanced-systems.ts:1394-1434`) and force-majeure reconciliation (`111-116`, `1010-1062`) |
| `htaLock` / `basisLock` | 2–4 / 0–2 | **not charged** (see prompt 34 F34-1) |
| `minimumPricePremium/Service` | 15–30 / 4 | min-price signing fee (`marketing-contracts.ts:604-636`) |

`CONTRACT_FEE_BANDS` (`calibrated-finance.ts:37-45`) are consumed by the live roll, cancel and relief settlement paths for the roll and shortfall bands. The HTA-lock and basis-lock bands are quoted only (F36-4).
