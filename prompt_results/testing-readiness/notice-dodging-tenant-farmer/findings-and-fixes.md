# Findings and fixes — notice-dodging tenant farmer (re-run 2026-11-28)

Ranked by severity. Evidence: `S` source-verified, `R` runtime-probed (Node 26 TS stripping), `A` committed-artifact. No source, test, config, golden, prompt or `lat.md/` file was changed by this audit; no live provider invoked.

## Open findings

### F-1 — MEDIUM — invalid crop-share due items are skipped silently (`S`)

`settleDueCropShare` uses bare `continue` for a missing agreement/lease id, missing `bu` lot, invalid `delivered`, non-positive share or failed sale (`engine/lease-engine.ts:1040,1105,1108,1125-1127`). No notice and no rejection code is emitted, so a silent under-settlement is not attributable in observation or replay.
**Fix:** in each `continue` branch, emit a deduplicated notice with a registered code (e.g. `CROP_SHARE_SETTLEMENT_SKIPPED`) naming `leaseId` and the skipped item id; add a regression asserting a scheduled-but-unsettled item produces an observable notice.

### F-2 — LOW — lease-liability audit bucket is easy to double count (`S`)

`leaseRentLiability` is an audit field deliberately excluded from NAV (`engine/scoring.ts:109`), while `contractedLeaseRentCents` (`:1146`) is already in obligations (`:1208`). A reader can misread the audit field as an omitted payable.
**Fix:** add a one-line note to `lat.md/scoring.md#NAV and outcomes` stating the audit bucket is excluded to avoid double counting. Documentation only.

## Now-fixed (prior findings resolved in current source)

- **ND-1 (High) caller-seeded crop-share split — FIXED.** Settlement now uses the canonical `CROP_SHARE_FIFTY_FIFTY_PCT` (`lease-engine.ts:1097`) and engine-priced gross via `sellSpotLot` (`:1113-1133`); the tool hardcodes 50/50 (`tools/registry/leases.ts:1362`); legacy `cropshare_<id>_*` funds keys are only cleaned up (`:1159-1162`). Verified `S`.
- **ND-2 (High) notice/renewal deadlines with no enabling tool — FIXED.** `observe-alerts.ts:580-595` now attaches `give_lease_notice` and `get_lease_status`, both registered (`tools/registry/leases.ts:1463,1413`); `visibleToolNames` front-loads `deadline.enablingTool` (`providers/prompt.ts:275-277`). Verified `S`.
- **ND-3 (Medium) rent authority unreachable — FIXED.** `renegotiateLeaseRent` now has registered public tools `request_rent_renegotiation` and `decide_rent_renegotiation` (`land-auctions.ts:582,688`) with owner-binding authority and a two-phase decision gate. Verified `S`.
- **ND-5 (Low) silent generic landlord fallback — FIXED/documented.** `landlordReputationKey` explicitly resolves the first agreement's named lessor for generic readers (`reputation.ts:167-179`). Verified `S`.

## Regression-safe behaviour confirmed

- Notice day 185 and missed-notice recurrence `termEndDay + 185` (`leases.ts:15-17,52-57`) `R`.
- Rent clamp `[0.9,1.1]×fair` with `BELOW_FLOOR`/`ABOVE_FAIR` outcomes `R`.
- Contracted rent stays in NAV obligations; audit bucket excluded `S`.
- Night caller for settlement: `finance/lending-night.ts:128` `S`.
