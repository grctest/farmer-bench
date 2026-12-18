# Stage 6 — Observation and alerts (warehouse receipt)

Verdict: **Partially functional**. Evidence class: **source-verified** (persona seed `1`, `standard`, 365-day horizon; runtime not re-probed).

## Trace

| Step | Current source |
|---|---|
| Status tool | `get_lender_status` (finance.ts 1500–1773): `borrowingBaseCents`, covenant results, `package`, `lineLimit`, `pledgedCollateral` (id, `valueCents`, `lienRelease`, `lienPayoff`, `pledged`), `pledgedCollateralIds`, `payoffReadyIds`, `releasedLienIds`, `enforcementActive`, `nextCovenantCheckDay`; phase `*`, domain finance. **No** `warehouseReceipt` flag, `receiptedGrainCents` or explicit `enablingTool` for a pledged-unpaid lot. |
| Observation | `observe.ts#LenderObservation` (3720–3737): `pledgedLots[{lotId, valueCents, warehouseReceipt, payoffReady, lienReleased}]`, `receiptedGrainCents`, `advanceCents`, `enablingTool`, `payoffEnablingTool` (3985–3999), wired into `buildObservation(state).lender` (4026). |
| Gating | `lenderObservation` early-returns `undefined` when there are no pledge ids, breaches and no defaulted loan (3964–3970), so a freshly receipted but unpledged lot is invisible — WR-2026-03. |
| Enabling-tool integrity | `validateRegisteredToolReference('get_lender_status')` / `('pay_off_lien')` (3971–3972); `enablingToolCoverageReport` and `assertRegisteredToolsInstalled` fail closed (`registry.ts` 1008–1016). |
| Rejection codes | `INELIGIBLE_COLLATERAL` + `record_warehouse_receipt`, `UNKNOWN_LOT`, `UNKNOWN_COLLATERAL`, `PAYOFF_REQUIRED`, `NOT_PLEDGED`, `INSUFFICIENT_FUNDS` + shortfall, `SALE_REQUIRES_LIEN_RELEASE` + `pay_off_lien`/`release_lien` — all non-destructive and specific. |
| Alerts / notices | `NOTICE-PLEDGE-*`, `NOTICE-LIEN-RELEASED-*`, `NOTICE-COVENANT-*`; `observe-alerts.ts#SALE_REQUIRES_LIEN_RELEASE → 'release_lien'` (4435); `core/errors.ts` code/message; observable `stateHashBefore` on refusals. |
| Hidden-lien check | Pledged lots are disclosed; no hidden lien for unpledged lots (`LIEN_LOCK_MODE = 'memo_only'` applies only to default-settlement liens with no pledge writer). |
| Ledger / NAV settlement | Observation tools are read-only; no posting, no NAV change. |

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Pledged lot + advance disclosed | Pass (observation) / Partial (`get_lender_status`) | `LenderObservation#pledgedLots`, `advanceCents` vs `get_lender_status#pledgedCollateral` + base. |
| Payoff prerequisite + next tool | Pass | `payoffReady`, `payoffEnablingTool`; `PAYOFF_REQUIRED`/`SALE_REQUIRES_LIEN_RELEASE` hints. |
| Receipt disclosed before pledge | **Fail** | Gated early return + no receipt fields in `get_lender_status` — WR-2026-03. |
| Specific, non-destructive rejections | Pass | Dedicated codes with `enablingTool` and unchanged state hash. |
| No hidden lien | Pass | Unpledged lots never blocked; badge shares guard decision. |

## Fix / regression

WR-2026-03 (Medium): remove the receipt-blind early return, add `receiptedLotIds` to `LenderObservation`, and mirror receipt fields + next tool into `get_lender_status`. Positive: receipt with no pledge is observable and names `pledge_collateral`. Negative: a farm with no receipt/pledge/breach/default still emits no lender observation.
