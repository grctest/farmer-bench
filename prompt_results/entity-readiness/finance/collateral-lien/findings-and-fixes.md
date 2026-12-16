# Findings and fixes — collateral and lien release

Re-derived from commit `04d291f4c`.

## LIEN-A — High [source-verified] — a refused sale records a covenant breach

- Where: refusal branches in `src/farmbench/tools/registry/markets.ts:760`, `markets-specialty.ts:957`, `machinery.ts:1503`, `logistics.ts:1487`, `leases.ts:1069`, `structures.ts:240` call `withCovenantMarker(state, COVENANT_COLLATERAL_SALE_MARKER)` while returning `SALE_REQUIRES_LIEN_RELEASE`.
- Why: no sale occurred, yet `no_collateral_sale_without_consent` is breached, pricing waiver fees, a spread step-up and eventually default.
- Fix: remove the marker from refusal branches; if an unconsented completed sale path exists, mark only there. Alternatively clear the marker when the lot remains owned.
- Positive regression: a blocked sale returns the code and leaves `applications` unchanged.
- Negative regression: a completed unconsented sale (if reachable) still breaches once.

## LIEN-B — Medium [source-verified] — covenant markers are permanent

- Where: `src/farmbench/engine/credit.ts#withCovenantMarker`; no clearing or year scoping.
- Why: one marker re-breaches every year, re-charging waiver fees and defaulting the line even after payoff.
- Fix: year-scope the marker or clear it on payoff/consent.
- Positive regression: year 1 is clean after payoff.
- Negative regression: an outstanding unconsented event still breaches.

## LIEN-C — Low [informational, source-verified] — alias tool names have no per-tool fallback keys

- Where: `src/farmbench/tools/input-schema-fallbacks.ts#CROSS_CUTTING_HANDLER_ARG_KEYS` has no entry for `record_collateral_pledge`/`record_lien_release`.
- Why: harmless today because `collateralId`/`collateral_id` are in `V3_HANDLER_ARG_KEYS` merged into every schema; a future narrowing would break the alias.
- Fix: add explicit per-tool keys. Positive: alias schema still admits `collateralId`. Negative: an unrelated key is not admitted.

## Resolved / not re-reported

- LIEN-01: canonical schemas admit handler-read aliases (`collateralId`, `loanId`, `rating`, `primePct`, `guaranteePct`, `downPaymentPct`, `consent`, deadline labels are in the request_credit/file_lender_package/enroll_insurance fallback entries).
- LIEN-02: `get_lender_status` top-level `rateBps` now uses the persisted rating; caller values are confined to `hypothetical` with `basis: hypothetical`.
- LIEN-03: outlet enumeration above; no mint path found.
