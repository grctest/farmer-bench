# Stage 6 — Certification gates

A missing certification must block the channel through the dispatcher and name the enabling tool. Current source blocks correctly but omits the tool hint and offers no pre-sale gate read.

## What works

- `sell_direct` checks `channel.requires_certification` against `activeCertifications(state.extendedSystems?.certifications, definitions, state.clock)` and rejects with `CERTIFICATION_REQUIRED` when absent (`src/farmbench/tools/registry/market-channels.ts:306-328`). [[lat.md/compliance-trade#Compliance and trade integrity#Certifications]]
- The gate is real and earnable in one season: `food_hub.requires_certification = local_csa` (`catalog/data/markets/markets.json:96`), and `local_csa` is a zero-transition certification certified on application (`createCertificationApplication`, `src/farmbench/engine/certifications.ts:342-352`; tool `apply_certification` in `src/farmbench/tools/registry/certification.ts:41,97-102`).
- `resolveCertificationSale` (`market-channels.ts:573-580`) also pays an active certification premium on the crop branch and reports `certificationPremiumPct` and `certificationFraudCaught` in the result (`:676-677`), so certification affects cash beyond the gate.
- `CERTIFICATION_REQUIRED` is a domain rejection mapped to `rejected` status (`src/farmbench/tools/tool-codes.ts`), so the agent sees a failure rather than a silent no-op.

## What is broken or missing for an AI agent

- The rejection data contains only `{channel, required}` (`market-channels.ts:323-327`) — no `enablingTool: 'apply_certification'` and no hint about the zero-transition path. An agent must guess the recovery tool.
- No read reports per-channel `gateSatisfied` (stage 1), so the agent discovers the gate only by triggering a rejection.
- The direct channel's premium and the certification premium stack multiplicatively (`:568-587`) with no published combined band, so an agent predicting cash from the headline premium will be wrong whenever a certification is active.

## How to fix

1. Add `enablingTool: 'apply_certification'`, a `certifiableInSeason` flag and the certification id to `CERTIFICATION_REQUIRED` data (`market-channels.ts:323-327`).
2. Expose `gateSatisfied` in `get_market_channels`/`get_market_standing`.
3. Publish the combined premium formula and cover it with a seeded before/after-certification test. [[lat.md/tool-domains#Tool domains#Result codes]]

## Evidence

`market-channels.ts:306-328,573-580,676-677`; `markets.json:96`; `certifications.ts:342-352`; `tools/registry/certification.ts:41,97-102`; `tool-codes.ts` domain codes. Source-verified; `--seed 1` probe EIO-blocked. [[lat.md/compliance-trade#Compliance and trade integrity#Certifications]]
