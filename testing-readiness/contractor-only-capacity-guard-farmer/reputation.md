# Reputation

**Verdict: GUARDED (mechanism), with an observability/authoring gap.** Contractor reputation now changes available capacity and the quoted rate; the score is visible via `get_reputation`, but no public tool writes the `contractor` counterparty directly.

## Design intent

`lat.md/community-welfare.md#Counterparty reputation` says reputation "adjusts prices and terms per counterparty" via `reputationPriceMultiplier`/`reputationTermsMultiplier`, is bounded, and is moved by `adjustReputation` ([[lat.md/community-welfare.md#Counterparty reputation]]). `lat.md/community-welfare.md#Community standing` covers neighbour standing changes. `lat.md/machinery-labor.md#Contractor capacity` explicitly links standing to custom-work capacity through `reputationAdjustedContractorCapacityPct`.

## Source trace

- `src/farmbench/engine/reputation.ts`: `COUNTERPARTY.contractor = 'contractor'` `:23`; `DEFAULT_REPUTATION_SCORE = 50` `:35`; `reputationPriceMultiplier` `:61` (`0.95 + score/1000`); `reputationTermsMultiplier` `:67` (`0.9 + score/500`); `getCounterpartyReputation` `:84`; `adjustReputation` `:119`; `reputationReport` `:226`.
- `src/farmbench/engine/contractor-capacity.ts:379` `reputationAdjustedContractorCapacityPct(remaining, score)` uses factor `0.8 + score/250` (neutral 50 → 1.0; 0 → 0.8; 100 → 1.2), clamped to `[0,100]`.
- `src/farmbench/engine/contractor-capacity.ts:327` `contractorAdjustedRemainingPct` applies the drawdown then the reputation factor.
- `src/farmbench/tools/registry/machinery.ts:82` `contractorContext` reads `getCounterpartyReputation(state, 'contractor').score`. It is consumed both by `get_machinery_status`'s contractor quote block (`:154-180`) and by both `bookContractor` calls (`:965`, `:1066`). This is the fix for the previously dead helper.
- `src/farmbench/tools/registry/community.ts:66` `get_reputation` publishes all counterparty scores; standing mutations (`share_equipment` `:267`, `donate` `:331`, `file_complaint` `:455`) and `record_ancillary_income` late hits move **neighbour:\*** or **regulator** scores, not `contractor`.
- `src/farmbench/engine/community.ts:170` `adjustNeighbourStanding` moves neighbour standing, which is not consumed by the contractor quote path.

## Observed (seed 1)

| Probe | Result |
|---|---|
| `get_reputation` opening | `contractor`: score **50**, band `neutral`, `lastReason: 'no history'`; 16 counterparties total. |
| Market view at score 50 | `till` remaining **84.62%**, quoted **2,589c**; `reputationAdjustedContractorCapacityPct(84.62, 50) = 84.62`. |
| Injected score 15 (watch) | `till` remaining **72.77%**, quoted **2,778c**; helper value 72.77. |
| Injected score 85 (trusted) | `till` remaining **96.46%**, quoted **2,505c**; helper value 96.46. |
| Booking consequence | `bookContractor` success/failure uses the adjusted remaining%, so a low score can turn a bookable week into `CONTRACTOR_UNAVAILABLE` and a high score can lower the quoted rate (verified through `contractorAdjustedRemainingPct`, `contractor-capacity.ts:327`). |
| Price/terms helpers | `reputationPriceMultiplier(15)=0.965`, `(85)=1.035`; `reputationTermsMultiplier(15)=0.93`, `(85)=1.07` — but these are used by sale paths, not by contractor quotes. |

Note: the score in this probe was injected directly into state for isolation; the shipped tool surface exposes no `contractor` reputation setter, so an agent cannot deliberately farm contractor reputation through a dedicated action. `needs runtime confirmation` whether normal play ever changes the `contractor` score (no caller found by grep; `recordSaleReputation` defaults to counterparty ids such as `elevator`).

## Relevance to agent-readiness-v2

`agent-readiness-v2/custom-hire-operator-farmer/stage-6-standing.md` **F6** ("reputation does not affect contractor quotes or capacity") and its exact fix ("thread the `contractor` reputation score into `contractorWeekQuote`/`bookContractor` via `reputationAdjustedContractorCapacityPct`") are now **implemented** in the current tree (`contractorContext`, `contractorAdjustedRemainingPct`, `get_machinery_status` quotes). The v2 caveat that "standing affects neighbour trade prices only" still holds for neighbour standing. This audit independently reproduces the new behaviour with concrete before/after numbers.

## Assessment

- **Guarded:** reputation → capacity → quote chain is live and observable in both the market view and the booking decision; `get_reputation` shows the score and band.
- **Partial:** no public tool to change the `contractor` score; neighbour standing remains disconnected from contractor access; the price/terms multipliers are a separate sale-side channel.
