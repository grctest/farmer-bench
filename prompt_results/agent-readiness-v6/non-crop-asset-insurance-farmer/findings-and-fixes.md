# Findings and fixes — the non-crop-asset-insurance farmer (renewed analysis, 2026-11-30 current-source trace)

Audit control: seed **1** (recorded, **not executed**); ruleset `standard`; opening scenario `standard`; horizon 365 days / 1460 ticks. No runtime provider, dispatcher probe, or `bun test` run. All claims **source-verified** against current `src/farmbench`; catalog/reference artifacts are labelled **committed-artifact**. Regression scenarios are proposed, not executed. No fix was applied.

## Resolved since the prior audit

- **INS-01 (was High) — RESOLVED.** The claim handler now derives `noticedLossDay` from the persisted policy's `claimLossDay` evidence and sets `const lossDay = noticedLossDay ?? callerLossDay`, pushing caller `lossDay` into `ignoredArgs` when it differs (`tools/registry/insurance.ts:301-312`). A late claim can no longer pass by naming `lossDay = currentDay`.
- **Resolved:** `coinsurancePayoutCents`/`claimNoticeMet`/`nonCropLapsedYear` and the claim/ledger code re-opened; `indemnityCentsFromPolicy` has a live Night caller at `finance/insurance-night.ts:241`.

## Still open

### INS-02 — High — underwriter inspection has no caller

**source-verified.** `underwriterInspection` (`engine/non-crop-insurance.ts:264-286`) returns `premiumUpliftPct`, `exclusions` and `renewalOffered`, but a source-wide check finds no caller (definition plus public re-exports only, verified). Upkeep debt and missing records never change non-crop coverage or premium, and no inspection enabling tool is published.

**Fix (exact symbol):** wire `src/farmbench/engine/non-crop-insurance.ts#underwriterInspection` into policy purchase/renewal: apply `premiumUpliftPct`, enforce `exclusions`, and expose an `inspect_policy` enabling tool when `renewalOffered === false`.

**Positive regression:** purchase/renew with high upkeep debt and missing records; assert uplifted premium, exclusions and the enabling tool; **Negative regression:** purchase/renew with clean records and zero debt; assert uplift 0, no exclusions and neutral premium.

