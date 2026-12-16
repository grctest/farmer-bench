# Stage 7 — Observation and alerts (collateral/lien)

Verdict: **Fully functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Status tool | `get_lender_status` publishes pledged collateral with value, `lienRelease`, `lienPayoff`, `pledged`, `payoffReadyIds`, `releasedLienIds`, enforcement and next covenant day | Pass |
| Notices | `COLLATERAL_PLEDGED`, `LIEN_RELEASED`, `COVENANT_WAIVER`, `COVENANT_DEFAULT` | Pass |
| Next enabling tool | Refusals name `pay_off_lien`/`release_lien`; payoff refusals name `borrow_operating_line` | Pass |
| Hidden state | The permanent marker is visible only indirectly via covenant notices, not as a raw applications entry readout | Partial (Low) |

Trace: `get_lender_status`; `lienSaleStatusForLot`. No High finding at this stage.
