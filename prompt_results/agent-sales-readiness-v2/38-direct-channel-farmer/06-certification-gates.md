# Stage 6 — Certification gates

Question: does a missing certification block the channel through the dispatcher, citing the enabling
tool?

## What works

- **source-verified** The crop path calls `resolveCertificationSale` with `outletCertification: channel.requires_certification` when defined (`market-channels.ts:1180-1195`), so a channel that requires a certification resolves eligibility against persisted certification state.
- **source-verified** A certification premium is applied to the price (`price = round(settledPrice × (1 + certifiedPct/100))`, `:1310-1320`) and the result echoes `certificationPremiumPct` plus `premiumWithheldReason` when withheld (`:1350-1360`).
- **source-verified** The sale path also refuses a suspended/blocked application through the shared resolution rules (`lat.md/compliance-trade.md#Certifications`).

## What is broken

- **source-verified** If `channel.requires_certification` is undefined, no certification gate is applied even if the channel's catalog record has a certification field under another name; the gate is purely catalog-driven and permissive by omission.
- **source-verified** The livestock-product branch does not echo the certification premium or withheld reason, so an animal-product direct sale hides why a premium was withheld.

Fix: require an explicit certification requirement on premium channels and echo the certification outcome in every branch.
