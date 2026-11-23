# Findings and fixes — contract default and appeal farmer

Severity-ranked findings from a source-verified audit of the default-and-appeal operational loop. Every section-4 symbol and every helper named in the docs was opened in source and its callers traced across `src/` and `tests/`; dispatcher routes, settlement cash/receivable postings, buyer standing and the live market tick were checked. The intended fixed-seed contrast probe could not run: one `--seed 1` attempt aborted on `Canonical JSON does not allow values of type undefined` (the brief predicted an EIO). Profit/settlement claims rest on source plus the committed `docs/reference/scripted-year-baseline.json`; no live model provider was used.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **Critical** | `buyerDefaultKey` markers are never written by production code, so the entire 50%-haircut / delayed-collection cascade is unreachable. | 1–5, 8 |
| F-02 | **Critical** | `appeal_contract_default` has no evidence gate and no evidence argument; it grants on a seeded `draw < 0.35`. | 6 |
| F-03 | **High** | Even when reached, the 50% haircut is fully reversed — the haircut half is re-booked as a full-value collection. | 2, 3, 8 |
| F-04 | Medium-High | `BUYER_DEFAULT_COLLECTION_DELAY_DAYS` drives only the notice text; the real due day uses a literal `+ 30`. | 3 |
| F-05 | Medium-High | A granted appeal restores neither the priced reputation hit nor any cash. | 5–7 |
| F-06 | Medium | `MIN_PRICE_FEE_BPS` is a dead documented constant; the charged fee comes from other helpers. | 8 |
| F-07 | Medium | Two unrelated buyer-standing fields are moved by default and appeal with no reconciliation. | 1, 4, 5 |
| F-08 | Medium | `clearBuyerDefaultMarkers` is a no-op on real appeals because markers are never written. | 4, 6 |
| F-09 | Info (probe limitation) | One fixed-seed `--seed 1` probe aborted on a canonical-JSON error; no runtime evidence obtainable. | 7 |
| F-10 | Info (works) | Engine-priced signing with caller-price rejection, live settlement, shortfall cash penalty, blacklist gate, reputation observability and 1460-tick clock. | all |
| F-11 | Medium | No committed artifact exercises default/appeal; baseline docs contradict the regenerated artifact. | 8 |

---

## F-01 — Critical — `buyerDefaultKey` markers are never written in production

- **Evidence:** `buyerDefaultKey` (`src/farmbench/engine/marketing-contracts.ts:54-56`) is read at `:506` in `settleDueForwardContracts`, consumed by `clearBuyerDefaultMarkers` at `:74`, and reached from `src/farmbench/tools/registry/market-channels.ts:23,124`. A caller trace across `src/` and `tests/` finds **no production write** of `buyer_default:<id>` into `programsState.applications`; the only injected markers are in `tests/unit/engine/markets-slot-depth.test.ts:245,267,348` and `tests/unit/engine/markets-lien-buyer-default.test.ts:225,254`. The live shortfall path updates `blacklistedBuyers` directly (`marketing-contracts.ts:882-886`) without writing a marker. [[lat.md/marketing-channels#Forward contracts and collections]]
- **Effect:** The buyer-default branch at `marketing-contracts.ts:503-652` — haircut, delayed collection, `_DEFAULT` notices, `counterpartyStanding` hit and `recordDefaultReputation` at `:651` — cannot fire in a real season. The agent never sees the documented marker via `get_programs` (`registry/observe.ts:1105-1114`), so the whole persona premise is inert.
- **Fix:** Push `buyerDefaultKey(contract.id)` into `programsState.applications` in both default paths (`:563-652` and `:861-916`) when `blacklistedBuyers` is updated, and add a dispatcher-level test asserting the marker appears after a forced default and disappears after a granted appeal.

## F-02 — Critical — no evidence gate on the appeal

- **Evidence:** `appeal_contract_default` (`src/farmbench/tools/registry/market-channels.ts:46-180`) reads only `buyer`/`buyerId` (`:57`). Grant is `uniform(...)` with `const granted = draw < 0.35` (`:77-91`); no evidence, marker, sign-off or weather-record argument is read. The fallback schema (`src/farmbench/tools/input-schema-fallbacks.json`, `tools.appeal_contract_default`) advertises generic keys but no evidence key. An evidence-gated helper does exist — `forceMajeureClaimStatus` (`marketing-contracts.ts:1070-1095`, live caller `advanced-systems.ts:1176`, requires `inspectorSignoff || weatherRecord`) — but the appeal never calls it. [[lat.md/tool-domains#Schema fallbacks]] [[lat.md/compliance-trade#Chain audit and verification]]
- **Effect:** "Appeal first without and then with the required marker evidence" is not executable: there is no evidence channel, and success is a seeded 35% coin flip. A denied appeal has no path to becoming a granted one by supplying evidence.
- **Fix:** Add a typed `evidence` argument and fallback-schema entry, require it via `forceMajeureClaimStatus` or a dedicated `appealEvidenceSatisfied` helper, and remove `draw < 0.35` (or keep randomness only for non-evidence cases with explicit documentation).

## F-03 — High — the haircut is fully reversed

- **Evidence:** `BUYER_DEFAULT_HAIRCUT_PCT = 0.5` (`marketing-contracts.ts:51`) reduces the paid amount at `:508-511`. The haircut half is then booked as a scheduled collection with `amountCents: haircutCents` (`:571-593,639-649`), and `settleDueCollections` posts that **full** amount to cash (`cash` debit / `marketing` credit at `:98-106`). The comment at `:568-570` explicitly says it is "not written off".
- **Effect:** After the delay the farm has received 100% of the receivable. Net haircut is zero; only cash timing changes. The agent cannot record a permanent 50% loss, and NAV is unaffected by the haircut.
- **Fix:** Decide the economics explicitly. For a real haircut, remove the `collectionBooking` and post the haircut to a loss account; for a pure delay, rename the mechanic/constant and correct [[lat.md/marketing-channels#Forward contracts and collections]] so "haircut" is not claimed.

## F-04 — Medium-High — the delay constant is decorative

- **Evidence:** `BUYER_DEFAULT_COLLECTION_DELAY_DAYS = 30` (`marketing-contracts.ts:59`) appears only in the `COLLECTION_PENDING` notice message (`:634`). The actual due day is `(contract.paymentDay ?? postingClock.day) + 30` using a literal at `:575`. Tests assert the constant equals 30 (`tests/unit/engine/markets-slot-depth.test.ts:296`) but never tie it to the booking.
- **Effect:** Changing the published constant changes the notice but not when cash lands — an uncalibrated advisory seam the agent cannot rely on.
- **Fix:** Replace the literal at `:575` with `BUYER_DEFAULT_COLLECTION_DELAY_DAYS` (with year rollover at `:581-585`) and add a fixed-seed assertion that the collection lands exactly that many days after the payment day.

## F-05 — Medium-High — appeal restores neither cash nor reputation

- **Evidence:** `appeal_contract_default` edits only `blacklistedBuyers`, `counterpartyStanding`, the $250 fee ledger and notices (`market-channels.ts:92-167`); it never calls `adjustReputation` and never posts a reversing entry. The default hit lives in `state.reputation.counterparties[buyer]` via `recordDefaultReputation` (`reputation.ts:164-176`) and is priced through `counterpartyReputationMultipliers` (`marketing-contracts.ts:687-691`, `reputation.ts:61-69`). [[lat.md/community-welfare#Counterparty reputation]]
- **Effect:** The `-25/-30` score, its `defaults`/`violations` counters and the up-to-5% forward-price penalty persist after a granted appeal. The agent's check "cash and reputation change only when the gate is cleared" fails symmetrically: reputation changes on default, not on appeal.
- **Fix:** On grant, call `adjustReputation(state, buyer, restorationPoints, 'contract appeal granted', clock)` (and decrement `defaults`); add a test comparing the buyer-specific forward quote before default, after default and after appeal.

## F-06 — Medium — `MIN_PRICE_FEE_BPS` is dead

- **Evidence:** `MIN_PRICE_FEE_BPS = 150` is defined at `src/farmbench/engine/marketing-contracts.ts:43` with no caller anywhere in `src/` or `tests/`. The charged min-price fee is `minimumPricePremiumCentsPerBu() + minimumPriceServiceFeeCentsPerBu()` at `:336-370`. [[lat.md/marketing-channels#Forward contracts and collections]] names the dead constant as pricing min-price terms.
- **Effect:** An agent reading the docs cannot predict the actual signing fee; the published constant is misleading.
- **Fix:** Delete the constant and fix the doc link, or bound the calibrated premium/service sum by 150 bps and assert the charged fee matches the documented formula.

## F-07 — Medium — two disconnected buyer-standing fields

- **Evidence:** `extendedSystems.marketSalePaths.counterpartyStanding` is edited at `marketing-contracts.ts:610-613,887-893` and `market-channels.ts:109-151`, exposed by `get_market_standing` (`market-channels.ts:184-203`). `reputation.counterparties[id].score` is edited by `reputation.ts:119-176`, exposed by `get_reputation` (`community.ts:69-99`) and `buildObservation` (`observe.ts:1138-1147,1263`). Neither tool reconciles them; `signForwardContract`'s blacklist gate (`:244-256`) reads only `marketSalePaths.blacklistedBuyers`.
- **Effect:** After an appeal the agent sees standing improve while the priced reputation score stays penalized, so the two tools disagree about "buyer standing".
- **Fix:** Publish a single reconciled buyer-standing view and gate offers on the same source of truth (e.g. marker plus `reputationBand(score)`), with a test that both views move together on default and appeal.

## F-08 — Medium — `clearBuyerDefaultMarkers` is vacuous

- **Evidence:** `clearBuyerDefaultMarkers` (`marketing-contracts.ts:66-78`) is correct in isolation (regression-tested at `tests/unit/engine/markets-slot-depth.test.ts:299-335`) and has exactly one production caller — the granted-appeal branch at `market-channels.ts:121-129`. With no writer for the markers (F-01), its input array never contains a `buyer_default:` entry in a real run.
- **Effect:** The comment that a granted appeal clears "the slate on both sides" (`market-channels.ts:118-120`) is false in production; the helper is effectively dead code.
- **Fix:** Make the helper live by landing F-01, and assert `get_programs` no longer lists the marker after a granted appeal while a denied appeal preserves it.

## F-09 — Info (probe limitation) — fixed-seed probe unreproducible

- **Evidence:** One attempted command `timeout 60 /workspace/.tools/bun run farmbench run --driver scripted_farm_year --seed 1` printed `{"level":"info","message":"run started","tool":"scripted_farm_year"}` then `Canonical JSON does not allow values of type undefined` and exited 1. The brief predicted `EIO reading .../core/rng.ts`; the observed error differs and is recorded verbatim. No result was generated.
- **Effect:** No default-vs-appeal runtime contrast, NAV, receivable or per-tool trace is available; all findings are source-plus-artifact verified. This is an environment/observability limitation, not a fabricated product result. [[lat.md/validity-evidence#Baselines]]
- **Fix:** Diagnose the undefined-field canonical serialization failure in the scripted driver and re-run this audit's probe; then commit a default/appeal scenario result for seeds 1/2/3.

## F-10 — Info (verified working, no fix required)

- **Evidence / live-caller chains:**
  - `sign_marketing_contract` rejects caller `price`/`priceCents` (`src/farmbench/tools/registry/markets.ts:861-878`) and passes the catalog base price (`:892`); `signForwardContract` prefers the market quote (`marketing-contracts.ts:291-294`) and derives price via `forwardOfferPriceCents` (`:310`, helper `:153-166`). The same quote is previewed by `get_market_offers` (`registry/observe.ts:1321,1351`).
  - `settleDueForwardContracts` is invoked each phase by the markets tick (`market-system.ts:24,184`) and posts graded, moisture-gated proceeds to cash or receivables (`marketing-contracts.ts:784-799,807-809,512-545`).
  - Forced shortfall defaults apply a real cash penalty (`marketing-contracts.ts:834-860`), blacklist (`:861-896`), standing hit and `recordDefaultReputation` (`:897-901`), with `CONTRACT_DEFAULT` notices (`:903-915`).
  - Blacklist genuinely blocks future offers with `BUYER_BLACKLISTED` and an `appealTool` hint (`:244-256`); reputation is observable via `get_reputation` (`community.ts:69-99`) and the `buildObservation` reputation view (`observe.ts:1138-1147,1263`).
  - Four-phase/365-day clock (1460 ticks; `clock.ts#PHASE_WINDOWS`, `calendar.ts#TICKS_PER_CROP_YEAR`) and double-entry ledger balance guard (`[[lat.md/finance#Ledger]]`) work ([[lat.md/simulation#Phase clock]]).
- **Effect:** The surrounding sales machinery is real and engine-priced; the failures above are confined to the default-marker and appeal seam.
- **Fix:** None required; preserve these behaviours when fixing F-01–F-08.

## F-11 — Medium — no committed artifact covers default/appeal; docs contradict the baseline

- **Evidence:** `docs/reference/scripted-year-baseline.json:16-44` records seed 1/2/3 profits +435,967 / +1,521,078 / +1,860,325¢ with `profitable:true`, but `src/farmbench/runner/scripted.ts` makes no contract, default or appeal tool calls. `README.md:5` still says the scripted driver is "not reliably profitable across fixed seeds", and [[lat.md/validity-evidence#Baselines]] simultaneously says "profitable on one of the three seeds" and "unprofitable on all three seeds". [[lat.md/agent-readiness#Sales and valuation prompts]]
- **Effect:** No published evidence shows haircut, delay, blacklist or appeal value reaching cash, receivables, NAV or buyer standing, and the docs cannot be used to set agent expectations about profitability.
- **Fix:** Add a `contract_default_appeal` driver with a committed before/after artifact (cash, receivables, NAV, `defaults`, `blacklistedBuyers`, buyer score), and align `README.md:5` and [[lat.md/validity-evidence#Baselines]] with the regenerated baseline. [[lat.md/validity#Publication gates]]

## Recommended fix order

1. **F-01** — write the `buyerDefaultKey` marker on default; nothing in the persona's loop is reachable until this exists.
2. **F-03, F-04** — settle the haircut economics (permanent loss vs pure delay) and make the delay constant drive the actual due day.
3. **F-02** — replace the coin-flip appeal with an evidence-gated decision, reusing `forceMajeureClaimStatus`.
4. **F-05, F-07, F-08** — restore reputation on grant, reconcile the two standing fields, and make `clearBuyerDefaultMarkers` live.
5. **F-06** — delete or wire `MIN_PRICE_FEE_BPS` and correct the doc link.
6. **F-09, F-11** — repair the fixed-seed runtime path, add a default/appeal driver artifact, and reconcile the profitability docs with the committed baseline; re-run this audit once probes work.
