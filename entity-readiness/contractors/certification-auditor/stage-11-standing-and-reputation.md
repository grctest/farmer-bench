# Stage 11 — Standing and reputation

**Question.** Does certification move buyer standing or reputation bands, or is it standing-neutral beyond the premium? Does suspension visibly affect a channel where documented?

**Stage verdict.** **Standing-neutral (explicit gap).** No engine path writes standing/reputation from certification state. Standing changes the base price in one sale outlet but cannot override the certified premium, and suspension blocks the one channel that declares `requires_certification`. All claims **source-verified**.

## Evidence matrix

| Claim | Evidence | Class | Gate |
|---|---|---|---|
| No standing/reputation writer from certification | grep of `certif` in `engine/buyer-standing.ts`, `engine/reputation.ts`, `engine/scoring.ts` returns none | source-verified | Effective ✗ (explicit gap) |
| Standing shapes base price, not certified premium | `market-channels.ts:660-677`: `directSalePriceCents(...,standing)` then multiply by certification premium; `settledLotPriceCents` consumes `counterpartyScore` only for the base | source-verified | Effective ✓ |
| Suspension blocks a documented channel | `market-channels.ts:368-389` + `catalog/data/markets/markets.json:96` (`requires_certification:'local_csa'`) | source-verified | Observable ✓ |
| `pollinator_friendly` "apiary standing" claim has no live caller | catalog description `certifications.json:79`; grep of `pollinator_friendly` outside catalog/schema/definition = none | source-verified | Effective ✗ (Low documentation drift) |
| Reputation read is available to agent | `observe-views.ts:721-733` publishes counterparty score/band/price multiplier with `enablingTool:'get_market_standing'` | source-verified | Observable ✓ |

## Full trace

- **Public tool/action + exact schema.** `get_market_standing` read (buyer standing), certification tools, direct-market sale; no tool sets standing from certification.
- **Registration / availability predicate.** Read tools are phase `*`/read-only as registered in their domain groups; certification tools as stage 1.
- **Handler.** `market-channels.ts` sale handler composes standing and certification as independent factors; no certification handler calls `recordBuyerSale`-style standing writes except the ordinary sale itself (`market-channels.ts:756` records buyer sale revenue, not a certification-driven delta).
- **Engine mutation.** Certification mutations remain confined to `extendedSystems.certifications`, compliance violations and notices; `state.reputation` is untouched.
- **Scheduler / Night caller.** None.
- **Persisted state + invariants.** `reputation` and `certifications` are separate state seams; `assertStateInvariants` validates them independently (`invariants.ts:142`, `invariants-community.ts`).
- **Observation / alert.** credentials view (stage 9) and buyer-standing view (`observe-views.ts:721-733`); no alert ties certification to standing.
- **Ledger / NAV settlement.** Premium and standing band premium are separate cash effects; no standing-related certification entry.
- **Exact source symbols.** `buyer-standing.ts#buyerStandingPremiumPct`, `reputation.ts#reputationPriceMultiplier`, `market-channels.ts:660-677,756`, `observe-views.ts:721-733`, `market-channels.ts:368-389`.
- **Evidence class.** source-verified; runtime not re-probed.

## Gaps and fixes

The standing-neutrality is recorded under `CA-07`: the `pollinator_friendly` catalog description implies an apiary-standing effect with no live caller. The premium path itself stays standing-neutral by design. Fix: correct the catalog description or add a state-derived standing delta with a live caller.
