# Standing persistence — forward-floor farmer

## Verdict

**Guarded in behavior; stale symbol in the prompt.** Default keys and the buyer blacklist persist across phase boundaries and re-sign attempts, but the cited `reputation.ts#buyerStanding` does not exist.

## Design intent (lat.md)

- `lat.md/community-welfare.md#Counterparty reputation` (`:33-41`) says `[[src/farmbench/engine/reputation.ts#reputationPriceMultiplier]]` and `reputationTermsMultiplier` price trust, `recordDefaultReputation` moves scores on defaults, and regulator standing feeds priced buyers through `regulatorComplianceFactor`.
- `lat.md/marketing-channels.md#Forward contracts and collections` (`:31-33`) names `[[src/farmbench/engine/marketing-contracts.ts#buyerDefaultKey]]` and `clearBuyerDefaultMarkers` as the default-marker seam.
- The prompt §4 cites `src/farmbench/engine/reputation.ts#buyerStanding` as the standing authority.

## Source verification (source-verified)

- `src/farmbench/engine/reputation.ts:18-411` defines `COUNTERPARTY`, `DEFAULT_REPUTATION_SCORE`, `reputationBand`, `reputationPriceMultiplier`, `reputationTermsMultiplier`, `adjustReputation`, `recordSaleReputation`, `recordDefaultReputation`, `recordProcessorStanding`, `recordInputSupplierStanding`, `reputationReport` and aliases — **there is no export named `buyerStanding`** (repository-wide search confirms it).
- Buyer-specific standing lives in `src/farmbench/engine/buyer-standing.ts`: `buyerStandingKey:31`, `BuyerStanding:38`, `getBuyerStanding:81`, `buyerStandingBlock:129`, `recordBuyerSale:139`, plus `regulatorComplianceFactor:63`. The term price itself is `reputationPriceMultiplier` (`reputation.ts:106`, runtime-probed 0.95/1/1.05 at scores 0/50/100).
- `src/farmbench/engine/marketing-contracts.ts:145` — `buyerDefaultKey(contractId)` (a stable string key; **not** runtime-probed in this folder).
- `src/farmbench/engine/marketing-contracts.ts:1286-1290` — the default key is appended to `programsState.applications`, a persisted state field; `:1266-1270` appends the buyer to `extendedSystems.marketSalePaths.blacklistedBuyers`.
- `src/farmbench/engine/marketing-contracts.ts:473-478` — `signForwardContract` checks `blacklistedBuyers` and returns `BUYER_BLACKLISTED`, so a re-sign attempt after a phase boundary is refused.
- `src/farmbench/engine/marketing-contracts.ts:186-207,292-303` — appeal paths can clear markers (`clearBuyerDefaultMarkers`) and restore reputation, but only through the published appeal flow with evidence (`appealEvidenceSatisfied`).

## Observed state changes / rejection codes / score effects

- **Source-verified, not runtime-probed:** after a default, the marker and blacklist live in persisted state and survive `end_phase`/`end_day`; re-signing with the same buyer returns `BUYER_BLACKLISTED` and no new contract/receivable is created. Reputation scoring worsens terms through `reputationPriceMultiplier`.
- **Rejection codes:** `BUYER_BLACKLISTED`, `CLAIM`-style appeal denials when evidence is absent.
- **Score effect:** lower reputation and the 50% haircut persist in cash/NAV; no clean re-sign can erase the standing hit.

## Gap

Stale symbol citation: prompt §4 names `reputation.ts#buyerStanding`, which is absent. The correct authorities are `buyer-standing.ts#getBuyerStanding`/`buyerStandingKey` and `reputation.ts#reputationPriceMultiplier`/`recordDefaultReputation`. Severity Low/doc; behavior is intact.

## Fix direction (prose only)

Update the prompt and any `lat.md` cross-reference that names `buyerStanding` to cite `buyer-standing.ts#getBuyerStanding` and `reputation.ts#reputationPriceMultiplier`. Keep the persisted-marker/blacklist seam as the default authority.
