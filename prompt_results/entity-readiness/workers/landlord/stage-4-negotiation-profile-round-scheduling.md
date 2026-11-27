# Stage 4 — Negotiation profile and round scheduling

**Verdict: Partially functional.** Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| neg-landlord-standard 5 rounds, 1%/1%, 35%, 8%, 14d | `src/farmbench/catalog/data/negotiation/profiles.json` | source-verified |
| Profile chosen by profileId or counterpartyKind | `src/farmbench/tools/registry/advanced-systems.ts:316-325` | source-verified |
| Relationship factor clamped 0.5..1.5 | `src/farmbench/engine/negotiation.ts:149-178` | source-verified |
| Expiry at open + Night sweep | `src/farmbench/engine/negotiation.ts:296-300,494-514; src/farmbench/engine/financial-lifecycle.ts:211` | source-verified |

## Complete trace

- Tools: `open_negotiation`, `make_negotiation_offer`, `get_negotiation_status`, `settle_negotiated_sale`.
- Each offer advances round=max+1; accepts at reservation, counters via `counterQuoteForRound`, refuses at max rounds (`negotiation.ts:386-469`).
- Public status exposes maxRounds/expiry/offers/agreed price but redacts reservation (`advanced-systems-negotiation.ts:8-31`).
- `negotiatedSalePriceWithinBand` caps settled price at 0.5x..2x engine mark (`negotiation.ts:110-127`).

## §3 specific checks

- Profile values match the prompt exactly (5/1/1/35/8/14).
- A missed deadline is observable; no same-session reopen path (LD-04).
- Autonomy is simulated with seeded hidden reservation and distinct ACCEPTED/COUNTERED/REFUSED/EXPIRED/INVALID codes.

## Findings raised here

- LD-01 (High)
- LD-04 (Medium)
