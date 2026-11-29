# Verification — negotiated-sale-and-lease marketer farmer

## Method

Source-only re-derivation from direct reads of `src/` and `lat.md/` at HEAD `b170eff` (2026-11-28). Design docs: `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`, plus `enterprise-economics.md#Options and negotiation`, `tool-domains.md#Negotiation session redaction`, `land-water.md#Leases`, `marketing-channels.md#Direct channels`. No `plans/`, `deferred/`, tests or `.cache` as authority.

## Evidence classes applied

| Class | Used for |
|---|---|
| source-verified | All stage traces, F108-01 and checked non-findings. |
| committed-artifact | `lat.md` closure notes. |
| runtime-probed | **None** — no authorized dispatcher probe. |
| historical | Earlier audit folders, leads only. |

## Recorded persona parameters

Seed `7`, ruleset `standard`, opening `default crop farm with sale lots and a leased parcel`, horizon `365 days (yearIndex 0)`; domains `output` sale and `lease` rent. No `bun test`, full check chain, live model or fixed-seed run.

## Source-level checks establishing F108-01

- `negotiationRelationshipFactor` is called only at session open (`negotiation.ts:194,230,305,330`) and in `submitNegotiationOffer` for fallback computation (`:402,451`) using the unchanged session score.
- No source write to `relationshipScore`/`relationshipFactor` exists after `createNegotiationSession`.
- `counterQuoteForRound` progress is a function of `round`, not standing (`negotiation.ts:268-275`).

## Limits

Source reasoning establishes the static relationship and the live session/settlement/expiry wiring; it cannot prove a two-domain negotiation run succeeds at runtime or that negotiated terms pay better than posted bids. Economic verdict: **Not verifiable**.
