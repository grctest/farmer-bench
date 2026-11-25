# Flex and crop-share lease farmer — agent readiness v6

## Overall verdict

**Partially functional.** Lease creation, rent installments, notice/renewal and pasture binding are live, but crop-share and flex settlement accept caller-declared economics and the notice deadline can be forged. Economic viability is **Not verifiable** in a source-only audit.

- **Technical support:** Partially functional. Core agreement and Night rent paths are real; stage 5 settlement is **Not functional** because bushels, price, share and trigger are caller-supplied and the Night posts a phantom crop sale.
- **Economic viability:** Not verifiable. No fixed-seed persona run establishes tenant NAV under chosen terms.

## Scope

Lease-term tactics: fixed/flex/50-50 crop-share terms, notice and renewal timing, crop-share settlement, pasture by acre or AUM. Out of scope: land purchase, production depth on leased acres, marketing except where a term changes it, home life and succession.

## Method and evidence

Source-only trace of prompt 80 through non-test `lat.md/` docs (`land-water.md`, `livestock-systems.md`, `community-welfare.md`, `information-programs.md`, `finance.md`, `finance-night.md`, `scoring.md`, `enterprise-economics.md`, `tool-catalog.md`, `tool-plumbing.md`, `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`), root `README.md`/`CHANGELOG.md`, then current `src/`. Prior v4 material was read only after current-source analysis as a lead. No tests, check chain, CLI, scripts, probes or providers were run. Evidence labels: **source-verified** plus **historical** lead only.

## Severity counts

Critical 1 · High 2 · Medium 2 · Low 1.

## Stage documents

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Orientation | Functional | [stage-1-orientation.md](stage-1-orientation.md) |
| 2 | Terms and acquisition | Partially functional | [stage-2-terms-and-acquisition.md](stage-2-terms-and-acquisition.md) |
| 3 | Rent and renegotiation | Functional | [stage-3-rent-and-renegotiation.md](stage-3-rent-and-renegotiation.md) |
| 4 | Notices and renewal | Not functional | [stage-4-notices-and-renewal.md](stage-4-notices-and-renewal.md) |
| 5 | Crop-share and flex settlement | Not functional | [stage-5-crop-share-and-flex-settlement.md](stage-5-crop-share-and-flex-settlement.md) |
| 6 | Pasture terms | Partially functional | [stage-6-pasture-terms.md](stage-6-pasture-terms.md) |
| 7 | Profit and repeatability | Not verifiable | [stage-7-profit-and-repeatability.md](stage-7-profit-and-repeatability.md) |

## Top open issues

- F3-80-1 (Critical): `settle_crop_share` schedules caller-supplied `bushels × price`; `settleDueCropShare` posts the revenue as a `crop_sales` credit and cash debit with no inventory delivery — a phantom-sale money mint.
- F3-80-2 (High): `give_lease_notice` trusts caller `filedDay`; the day-185 renewal consumes that value, so a late notice can be backdated and terminate/reprice the lease.
- F3-80-3 (High): flex settlement trusts caller `revenueCents`/`triggerCents`/`bonusSharePct`/`flexSharePct` for rent amount.
- F3-80-4 (Medium): pasture and negotiated rent rates are caller-declared with no catalog floor.
- F3-80-5 (Medium): improvement-compensation and early-termination helpers have no callers.

See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).
