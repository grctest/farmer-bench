# Stage 7 — Sale and profit

**Verdict: Not demonstrated.**

The sale mechanics exist (spot in the evening, direct channels, forward contracts, elevator settlement, receivables), and every information cost posts to a real ledger account. But the persona's economic claim — that information spending changes yield and profit for the better — cannot be established from source, and the committed evidence points the other way: the only committed 365-day reference attempts are unprofitable and harvested zero crop lots. No runtime run was made in this audit, so no profit claim is possible here.

## Evidence matrix

| Claim | Public tool / action | Handler / engine symbol | Evidence class | Result |
| --- | --- | --- | --- | --- |
| Harvest creates saleable lots | `harvest_field` | work-order completion → `crop-completion-harvest.ts#applyHarvestCompletion` → `harvest.ts#harvestToInventory` | source-verified | Pass (mechanics) |
| Spot sale settles the graded lot | `sell_spot` (phase `E`) | `markets-tool-sell-spot.ts` → `markets.ts#sellSpotLot` / `spotQuoteForLot` | source-verified | Pass |
| Caller price cannot mint | `sell_spot` | caller price overridden unless state-derived; sample grade always engine quote | source-verified | Pass |
| Direct channels price standing and labour | `sell_direct` (`M/A/E`) | `direct-channels.ts#directSalePriceCents`, `directLabourCostCents`, standing deltas | source-verified | Pass |
| Forward contract locks bounded price | `sign_marketing_contract` (`M/A/E`) | `marketing-contracts.ts#signForwardContract` clamps to `FORWARD_TERM_BANDS`; optional basis signal through `adviceBasisLockDecision` | source-verified | Pass |
| Contract delivery respects liens | contract settlement | `lienSaleGuard` before sale; pledged lots stay unsold with `pay_off_lien` | source-verified | Pass |
| Info spending posts once to cash | `buy_sensor`, `subscribe`, `scout_field_visit`, `soil_test`, `order_imagery`, `run_strip_trial`, `release_beneficials`, `install_wildlife_control`, `get_advice` | `payCash`/`postLedgerEntry` with cash contra | source-verified | Pass |
| Sensor purchases are NAV assets | `buy_sensor` | `scoring.ts#sensorCapitalCents` prices active catalog sensors at cost until expiry | source-verified | Pass |
| Subscriptions / trials / scouting / imagery add NAV | none | no NAV bucket; they are expenses or information | source-verified | Gap by design |
| Information spending raises yield | cross-cutting | no calibrated evidence; noise reaches mostly advisory reads and two bounded settlement channels | source-verified + committed-artifact | **Not established** (PAF-07) |
| A second information cycle is repeatable in-horizon | cross-cutting | subscriptions last 365 inclusive days; sensors last 1,460–3,650 days; only scouting/imagery/trials can repeat | source-verified | **Not repeatable for subscriptions/sensors** |
| Committed 365-day run is profitable | reference artifact | `docs/reference/scripted-year-baseline.json`: seeds 1/2/3 profit −23,045,970 / −27,508,202 / −16,597,981 cents, `profitable: false` | committed-artifact (dated 2025-11-30) | **Fail** |
| Committed 365-day run harvests a crop | reference artifact | `harvestedCropLots: 0` on all three seeds | committed-artifact (dated 2025-11-30) | **Fail** |

## Full trace

### 1. Discovery and reachability

- `sell_spot` is evening-only; `sell_direct` and `sign_marketing_contract` run `M/A/E`; `settle_elevator` needs a same-day delivery booking; `haul_load` needs a scheduled delivery.
- At opening there is inventory (diesel, seed, fertilizer) but no harvested crop lot, so a crop sale is reachable only after a successful plant → grow → harvest chain.

### 2. Execution

- Harvest completion mints lots with engine-stamped grade, moisture, variety/programme identity and storage quality.
- `sell_spot` resolves the lot, applies the engine quote chain (`spotQuoteForLot`, `effectiveGradeForLot`, buyer standing), enforces the lien gate, and posts a balanced cash/receivable entry. A fresh price-advice signal can shift the quote by at most ±1%.
- `sell_direct` prices the channel premium scaled by standing, charges labour, and moves standing from the persisted delivery outcome (not a caller flag).
- `sign_marketing_contract` stores a forward with clamped price/floor/basis; delivery settles through the Night contract pass, with shortfall penalties and buyback.

### 3. Ledger and NAV reconciliation

For an information-only spend of X cents:
- cash falls by X (cash credit, expense debit), so NAV falls by X unless the spend creates an asset;
- sensors add up to X back as a NAV asset (at catalog cost until expiry), so their net NAV effect at purchase is ~0, and the fidelity benefit must still pay;
- subscriptions, scouting, soil tests, imagery, trials, advice and releases create no NAV asset, so NAV falls by X immediately; the only way to recover it is through higher yield/revenue, which is not established;
- the harvest and sale path then realizes revenue into cash (or receivables for contracts), inventory leaves, and scoring recomputes NAV from posted balances (`scoring.ts#computeNav`), so the arithmetic reconciles even when the economics do not.

### 4. Observation

The observation publishes saleable lots, buyer standing, marketing signals, cash-flow/payables and the previous-day result, so the agent can see the effect of a sale. Information reads are labelled advisory (`settlementInput: false`) where they are projections.

### 5. Repeatability

- Scouting, imagery, soil tests, trials and beneficial releases can repeat within the year (each with its own caps and expiry).
- A subscription is prepaid for a full 365-day term with inclusive expiry, so buying a second one inside the same scored year has no remaining season; a sensor cannot be replaced until its lifetime expires. A true second information cycle is therefore not runnable inside one 365-day horizon for the two biggest information purchases.
- The reference artifact's 120 lens counterfactuals contain no information/sensor lens, so there is no committed paired comparison of "careful information spending" versus "none" for this persona. The v6 persona registry declares a `v6-paid-weather-service-farmer` lane, but it is not in the committed artifact and no result for it is available here.

### 6. Economics verdict

- **Technical support:** the tools and settlement paths exist and are reachable; the persona's actions are all expressible.
- **Economic viability:** not demonstrated. The only committed 365-day reference attempts lose 47%–78% of opening NAV, harvest nothing, and there is no committed counterfactual showing any information purchase paying. The VRI channel is exploitable rather than economically meaningful (PAF-01). Any claim that this persona can profit is unsupported by current evidence; a fixed-seed agent run would be required to test it.

## Issues

- **PAF-07** (Medium): information economics unevidenced.
- **PAF-01** (High): VRI caller multipliers.
- **PAF-09** (Medium): trial acreage pricing.
