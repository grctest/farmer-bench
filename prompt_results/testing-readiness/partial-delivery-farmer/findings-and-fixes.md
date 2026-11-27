# Findings and fixes — partial-delivery farmer

Severity-ranked from current source plus one deterministic pure-function probe. No full dispatcher/session probe and no model provider were run. IDs local (`PD-*`). **[SV]** = source-verified; **[RP]** = runtime-probed pure function.

## Ranked summary

| ID | Severity | Evidence | Finding |
|---|---|---|---|
| PD-1 | **Medium** | SV | Prompt cites `reputation.ts#buyerStanding`, which does not exist; the real honey-band helper is in `apiary-quality.ts`, and the priced-sale authority is `getBuyerStanding` |
| PD-2 | **Low / Design** | SV | "Neutral compliance weight" is stale: `REGULATOR_COMPLIANCE_WEIGHT = 0.25` deliberately folds regulator standing into buyer prices (downward only) |
| PD-3 | **Design** | SV | Multiple standing-related helpers exist across modules; only priced outlets converge on `getBuyerStanding`, so "one accessor" is a convention rather than a type-level guarantee |

---

### PD-1 — Stale symbol citation: `reputation.ts#buyerStanding` (Medium) [SV]

**Where:** prompt §4 and §3.4; `src/farmbench/engine/reputation.ts:18-411` (full export list); actual `buyerStanding` at `src/farmbench/engine/apiary-quality.ts:457-479`; priced-sale authority `src/farmbench/engine/buyer-standing.ts#getBuyerStanding:81-126`.

**Observed:** `reputation.ts` has no `buyerStanding` export. The same-named function in `apiary-quality.ts` scores honey buyer bands from delivered/missed contracts and residue violations and is not used by general livestock/crop sale gates. The single priced-sale reader is `buyer-standing.ts#getBuyerStanding`, which no prompt §4 line names.

**Proposed fix (prose):**
1. Correct the prompt/documentation citation to `buyer-standing.ts#getBuyerStanding` and `#buyerStandingBlock`, and link `apiary-quality.ts#buyerStanding` explicitly as the honey-band helper.
2. Add a doc note in `lat.md/community-welfare.md#Counterparty reputation` distinguishing the two so future audits do not re-report the stale path.
3. If a single symbol name is desired for discoverability, re-export `getBuyerStanding` as `buyerStanding` from `buyer-standing.ts` (alias only, no second implementation) and update callers.

### PD-2 — Compliance weight is 0.25, not neutral (Low / Design) [SV]

**Where:** `src/farmbench/engine/buyer-standing.ts#REGULATOR_COMPLIANCE_WEIGHT:60`, `#regulatorComplianceFactor:63-72`, `#getBuyerStanding:100,111-116`.

**Observed:** at regulator score 50 the factor is exactly 1 (neutral baselines preserved); at lower scores it multiplies the buyer price/terms multiplier downward. This is documented design in `lat.md/community-welfare.md#Counterparty reputation` and cannot be raised by caller input.

**Proposed fix (prose):** documentation-only — update the prompt's expectation to "bounded, downward-only compliance weight" rather than "neutral compliance weight"; keep the weighted factor because removing it would make regulator standing write-only again.

### PD-3 — "One accessor" is a convention (Design) [SV]

**Where:** `buyer-standing.ts#getBuyerStanding`, `reputation.ts#reputationPriceMultiplier`, `apiary-quality.ts#buyerStanding`, `direct-channels.ts#clampStanding`, `marketing-contracts.ts` buyer-default helpers.

**Observed:** priced outlets reviewed (spot, direct, elevator, specialty/forward) all resolve standing through `getBuyerStanding`/`buyerStandingBlock`; the other helpers are rate functions or domain-specific band builders, not competing admission decisions. No blacklisted buyer was found priced by an alternate path.

**Proposed fix (prose):** make the convention explicit by exporting a single `priceBuyerTerms(state,buyerId)` wrapper that returns `priceMultiplier`, `termsMultiplier`, `blacklisted` and `deliveryMissPenaltyCents`, and require sale handlers to use it; add a code-search check that no sale handler imports `reputationPriceMultiplier` directly.

---

## Verified as guarded (fixes must not break these)

- Fractional head rejected; integer write-down conserves value exactly (`livestock-value.ts:129-177`, RP).
- Over-request capped at available head; zero head → zero value (RP).
- `buyerStandingBlock` precedes pricing in `sell_spot`, direct channels and elevator fills.
- Rejections return unchanged state and remain retryable via dispatcher idempotency.
