# Findings and fixes — roll / cancel / force majeure

All findings are source-verified; no runtime probe was run.

## [INVALIDATED] F36-1 (High) — Force-majeure relief is unreachable: no tool produces the evidence

- **Evidence class:** source-verified.
- **Location:** `tools/registry/advanced-systems.ts:1486-1573`; `engine/marketing-contracts.ts:232-294`, `1613-1638`.
- **Detail:** the claim requires `state.forceMajeure.filed` with `zeroTicks >= windowTicks`, or a safety-inspection notice/application. The only writer of `state.forceMajeure` is `fileForceMajeureRecord`, which has no caller; `file_force_majeure` is referenced as `evidenceTool` (`market-channels.ts:253`) but is not a registered tool; `SAFETY_INSPECTION_DONE` has no writer.
- **Why it matters:** the advertised "grant relief with evidence" capability is dead; every claim returns `CLAIM_DENIED`.
- **Exact fix:** register a `file_force_majeure` tool that dispatches to `fileForceMajeureRecord` using real zero-trafficability tick evidence, and add a safety-inspection recorder (or accept a persisted event record).
- **Positive regression:** seed 42, a filed force-majeure record with `zeroTicks >= windowTicks` -> `claim_force_majeure` returns `ACT_OF_GOD`, contract status becomes relieved, and the reconciliation fee posts at delivery.
- **Negative regression:** no filing -> `CLAIM_DENIED` and contract stays open.
- **Invalidation (enhancement pass):** the premise is false in the current tree. `file_force_majeure` is registered at `compliance.ts:805-861` (domain `compliance`, phase `*`) and calls `fileForceMajeureRecord` at `compliance.ts:842` with `zeroTicks` derived from non-trafficable fields and `windowTicks: 4`. `schedule_safety_inspection` and `complete_safety_inspection` are registered at `labor.ts:2099-2214`; completion writes `safety_inspection_done:<year>` and a `SAFETY_INSPECTION_DONE` notice (`safety.ts:313-360`). `claim_force_majeure` reads exactly those state fields (`advanced-systems.ts:1512-1526`), so relief is reachable in normal play once a field is non-trafficable or an inspection is completed.

## F36-2 (High) — Sign-then-cancel can mint cash from the forward premium

- **Evidence class:** source-verified (arithmetic).
- **Location:** `marketing-contracts.ts:388-401` (offer = spot x 1.045), `1546-1599` (cancel net), `advanced-systems.ts:1394-1411` (posts gain to cash).
- **Detail:** for a plain forward, `net = qty*(offer - (spot+15)) - fee`. With `offer = 1.045*spot` and fee ~12.5/bu, net > 0 when `0.045*spot > 27.5`, i.e. spot > ~611 c/bu. Soybean fallback is 1,200 c/bu (`markets.ts:BASE_PRICES_CENTS`), giving a large positive net for a same-tick sign+cancel.
- **Why it matters:** it is an economically exploitable, risk-free cash gain: the premium intended to pay for delivery is captured instantly.
- **Re-verified:** `forwardOfferPriceCents = round(spot * 10450/10000)` (`marketing-contracts.ts:388-401`); `netCents = contractedCents - buybackCents - feeCents` with `buyback = qty*(spot+15)` (`marketing-contracts.ts:1584-1594`); the positive net is posted cash debit / marketing credit (`advanced-systems.ts:1394-1411`) (source-verified). The cancel tool re-reads the same `marketPrice` in the same tick (`advanced-systems.ts:1364-1365`), so the sign quote and cancel spot agree.
- **Exact fix:** make the cancel buyback reference the contract price (not spot), or floor the cancel net at `-fee` and treat any positive mark as a receivable settled at delivery; alternatively charge the full forward premium on early cancel.
- **Assessment of fixes:** the first option is the safest: `buyback = qty * contractPrice` makes a same-tick cancel net exactly `-fee`, while a later price move no longer turns the premium into free cash. The receivable option keeps mark-to-market but must post to `receivables`, not cash, or the mint returns via collection. Charging the premium is equivalent to the first option only for plain forwards; HTA/basis/min-price already sign at spot, so they need the same rule stated separately. Regression: sign a plain forward at spot 1,200 and cancel same tick -> cash does not increase; cancel after spot falls -> still pays the buyback and fee.
- **Positive regression:** sign forward at spot 1,200 then cancel same tick -> cash does not increase (net <= 0).
- **Negative regression:** canceling a deeply out-of-the-money contract (spot far below contract price) still costs the buyback and fee.

## F36-3 (Medium -> Low) — Cancellation fee is not separately observable

- **Evidence class:** source-verified.
- **Location:** `advanced-systems.ts:1394-1434`.
- **Detail:** only the net is posted; the fee appears in the notice/detail, not as a ledger line.
- **Why it matters:** an agent cannot reconcile the published fee against its ledger.
- **Re-verified:** the ledger gets one net entry only (`advanced-systems.ts:1394-1434`), but the tool result spreads `outcome`, which includes `feeCents`, `buybackCents` and `publishedFeeCents` (`advanced-systems.ts:1473-1477`; `marketing-contracts.ts:1591-1598`) (source-verified). The fee is therefore observable to the agent in the tool response, just not in the ledger; that lowers the severity from material friction to an audit-trail gap.
- **Exact fix:** post the buyback and the fee as two ledger lines (or include `feeCents` in a structured receipt the read tools expose).
- **Positive regression:** ledger shows a `cancel fee` line equal to `outcome.feeCents`.
- **Negative regression:** zero-fee cancel has no fee line.

## F36-4 (Medium) — HTA-lock and basis-lock fee bands are quoted but never charged

- **Evidence class:** source-verified.
- **Location:** `calibrated-finance.ts:38`, `41`; see prompt 34 F34-1.
- **Re-verified:** both helpers are consumed only by the fee menu, advice and observation (`marketing-contracts.ts:62`, `77`; `market-advice.ts:262`, `270`; `observe-views.ts:1251`); no signing or pricing path posts them (source-verified).
- **Exact fix:** charge them on the corresponding signing/pricing path.
- **Positive regression / negative regression:** as in F34-1.
- **Cross-report note:** this is the same root cause as F34-1; treat F34-1 as canonical and do not apply two independent fee postings.

## F36-5 (Low) — Roll spread is reported but not settled

- **Evidence class:** source-verified.
- **Location:** `advanced-systems.ts:1166-1180`.
- **Detail:** `priceDeltaCents` is returned but no ledger entry is posted for it; the re-priced contract realizes it only at delivery.
- **Re-verified:** `contractRollOutcome` returns `priceDeltaCents = qty*(new-old)` and `netCents = priceDelta - fee` (`marketing-contracts.ts:1518-1524`); the tool posts only the fee (`advanced-systems.ts:1103-1129`) and writes the new contract price (`1146-1164`) (source-verified).
- **Exact fix:** document that the roll spread is unrealized until settlement, or post the mark.
- **Positive regression:** roll receipt includes the unrealized spread note.
- **Negative regression:** roll fee still posts immediately.

## New findings (enhancement pass)

## NEW-01 (Medium) — Rolling an HTA re-prices it, bypassing the one-shot `price_hta` lock

- **Evidence class:** source-verified.
- **Location:** `advanced-systems.ts:1146-1152`; `marketing-contracts.ts:730-742`.
- **Detail:** `price_hta` refuses a second lock because "re-pricing would let the agent hold a free option and lock again on the best spot day" (`marketing-contracts.ts:730-742`). But `roll_forward_contract` unconditionally sets `priceCentsPerUnit = spotPriceCents` and, for an HTA, `htaPriced: true` (`advanced-systems.ts:1146-1152`). An agent can therefore roll a priced HTA on any favourable day, re-locking at the new spot for only the roll fee (3–5 c/bu midpoint 4 c/bu), and can also lock an unpriced HTA without calling `price_hta`.
- **Why it matters:** the one-shot lock invariant is enforceable only through one tool; the roll path is a cheap re-lock and defeats the documented anti-option guard.
- **Exact fix:** in `roll_forward_contract`, preserve `htaPriced` and the existing locked price for an already-priced HTA (roll only the delivery date), and refuse or require `price_hta` for an unpriced HTA; if the HTA is meant to re-lock on roll, charge the HTA lock fee as well and document it.
- **Positive regression:** priced HTA at 500c, spot rises to 600c, roll -> contract price stays 500c and only the roll fee is charged.
- **Negative regression:** unpriced HTA rolled -> remains unpriced and settles at delivery spot; plain forward roll still re-prices at spot.

## Enhancement pass summary

| ID | Disposition | Severity | Evidence |
|---|---|---|---|
| F36-1 | Invalidated: evidence tools exist | High (void) | `compliance.ts:805-861`; `labor.ts:2099-2214`; `safety.ts:313-360` |
| F36-2 | Confirmed; fix assessment added (contract-price buyback safest) | High | `marketing-contracts.ts:388-401`, `1584-1594`; `advanced-systems.ts:1394-1411` |
| F36-3 | Corrected (fee is in the tool result; ledger-only gap) | Medium -> Low | `advanced-systems.ts:1473-1477` |
| F36-4 | Confirmed; canonical ID is F34-1 | Medium | `marketing-contracts.ts:62`, `77`; `market-advice.ts:262`, `270` |
| F36-5 | Confirmed | Low | `advanced-systems.ts:1103-1164`; `marketing-contracts.ts:1518-1524` |
| NEW-01 | New | Medium | `advanced-systems.ts:1146-1152`; `marketing-contracts.ts:730-742` |

Counts: 3 confirmed, 1 corrected, 1 invalidated, 1 new. All claims source-verified; runtime not re-probed.
