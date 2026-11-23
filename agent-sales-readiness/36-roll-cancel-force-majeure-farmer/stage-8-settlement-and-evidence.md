# Stage 8 — Settlement and evidence

The final check is whether a fixed-seed 365-day year shows roll, buyback and relief value actually landing in cash, receivables, NAV or buyer standing. For roll and cancel the settlement mechanics are real and auditable in source; for force majeure they are unreachable; and for all three there is **no committed artifact** that exercises them, because the scripted driver never signs or mutates a marketing contract.

## What works

- Roll fee and cancel net reach cash through the double-entry ledger: `postLedgerEntry` pairs `marketing` with `cash`, and `finance.cashCents` is recomputed from `accountBalanceCents` (`src/farmbench/tools/registry/advanced-systems.ts:920-948,1052-1093`). [[lat.md/marketing-channels#Forward contracts and collections]] [[lat.md/finance#Ledger]]
- The normal forward settlement path shows how contract value reaches cash/receivables and NAV-adjacent standing: `settleDueForwardContracts` grades and delivers lots against `open` contracts, pays `cash` or `receivables` for `deferred_pay` (`:784-809`), applies shortfall penalties to cash (`:834-860`), moves `counterpartyStanding`, `defaults` and `blacklistedBuyers` (`:861-916`), and calls `recordSaleReputation`/`recordDefaultReputation` (`:651,897-901,917-919`). [[lat.md/events-markets#Contracts and futures]]
- `settleDueCollections` collects deferred receivables into cash on their due day (`marketing-contracts.ts:81-120`), so a priced contract's value is not trapped on the books. [[lat.md/marketing-channels#Forward contracts and collections]]
- Cancelled and relieved contracts are excluded from re-settlement because that path only processes `status === 'open'` (`:655-662`), so the immediate cash posting (cancel) or status flip (relief) cannot be double-counted.
- The phase clock runs 4 × 365 = 1460 ticks (`src/farmbench/engine/clock.ts#PHASE_WINDOWS`, `src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR`), and `market-system.ts:24,184` invokes the contract settlement each phase. [[lat.md/simulation#Phase clock]]

## What is broken or missing for an AI agent

- **No artifact for this loop.** `src/farmbench/runner/scripted.ts` invokes tools at `:116` and `:826` but never calls `sign_marketing_contract`, `roll_forward_contract`, `cancel_forward_contract` or `claim_force_majeure`. `docs/reference/scripted-year-baseline.json:16-44` reports seed 1/2/3 profits +435,967 / +1,521,078 / +1,860,325¢ (`profitable:true`, one harvested lot each); that is reproducibility evidence for generic crop/livestock scripted play, **not** evidence that any roll, buyback or relief fee landed. [[lat.md/validity-evidence#Baselines]]
- **Docs contradict the artifact.** `README.md:5` still says the scripted driver is "not reliably profitable across fixed seeds", and [[lat.md/validity-evidence#Baselines]] simultaneously says "profitable on one of the three seeds" and "unprofitable on all three seeds", while the committed JSON marks all three profitable. An agent cannot set expectations from the prose.
- **Relief has no financial delta even if reached.** A granted claim sets `status:'settled'`, `settlementCents: 0` and full delivered quantity with no ledger posting (`advanced-systems.ts:1193-1231`), so "relief changes the outcome" is only observable as a contract status and a notice — no cash, receivable, NAV or standing movement. Combined with F-01, this makes the entire evidence-gated-relief half of the persona cosmetic in a live run.
- **Cancel never moves buyer standing** (F-06): the voluntary-cancel handler omits the reputation/standing calls that the involuntary-shortfall path applies (`marketing-contracts.ts:861-918`), so a standing check before and after a buyback shows no change.
- **NAV bucket coverage** is not established for contract fees: the roll/cancel postings touch `cash`/`marketing` ledger accounts, but no counterfactual compares NAV with and without the published fees, so a 4¢/bu roll fee (or its bypassed 1¢/bu variant) is not proven to move the score. [[lat.md/validity#Publication gates]]

## How to fix

- Add a `roll_cancel_relief` lifecycle driver that, under seeds 1/2/3, signs a forward, rolls it, cancels a second at spot, and files force-majeure claims without and with engine-produced evidence; commit a JSON artifact with per-step `cashCents`, `receivables`, `ledger` entries, contract statuses, `counterpartyStanding` and terminal NAV.
- Extend `scripts/check-reference-year.ts` to verify the new artifact's fee postings, and enforce a fee-invariant assertion (published band midpoint charged unless an explicitly audited override path is used). [[lat.md/validity#Exploits, metamorphic, and counterfactual]]
- Land F-01 and the safety-inspection wiring first; otherwise the driver can only demonstrate a denied claim. Decide and document whether granted relief should post a receivable/NAV reconciliation or remain a pure status remedy.
- Reconcile `README.md:5` and [[lat.md/validity-evidence#Baselines]] with the regenerated baseline so the published numbers are internally consistent.

## Evidence

Source-verified: `advanced-systems.ts:920-948,1052-1093,1193-1231`; `marketing-contracts.ts:81-120,651,655-662,784-809,834-860,861-919`; `market-system.ts:24,184`; `scripted.ts:15-16,116,826`; `docs/reference/scripted-year-baseline.json:16-44`; `README.md:5`; `clock.ts#PHASE_WINDOWS`; `calendar.ts#TICKS_PER_CROP_YEAR`. Runtime dispatcher probe unavailable (see folder README / F-08).
