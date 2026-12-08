# Findings and fixes — dairy cow and milk

Ranked Critical / High / Medium / Low. No Critical or High finding was established from source.

## Resolved since prior audit

No prior `prompt_results/consequences/animals/03-dairy-cow-and-milk/` report exists in
this workspace, so there is nothing to mark resolved or still-open.

## F-01 — Disposal compounding runs unconditionally despite an opt-in contract

- **Severity:** Medium
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/finance/lifecycle-night.ts:51`
  (`advanceDisposalCompounding`), `src/farmbench/engine/livestock-husbandry.ts:1675`,
  flag field at `src/farmbench/engine/livestock-husbandry.ts:54`
- **Why it matters:** `lat.md/livestock-systems.md:79` says compounding is gated by
  `enableDisposalCompounding` and that standard runs post nothing. The Night close calls
  it unconditionally and the flag has no live reader, so a standard dairy run can post
  the disposal fine and seed an enteric outbreak the design calls opt-in.
- **Re-verified:** `finance/lifecycle-night.ts:51` unconditional call; the flag at
  `livestock-husbandry.ts:54` is documented legacy/unread (`:50-53`) and always-on is
  documented at `:1667-1669`, while `lat.md/livestock-systems.md:79` still says opt-in.
  (source-verified)
- **Exact fix:** guard the `lifecycle-night.ts` call on the persisted flag, publishing
  `disposalCompoundingPreview` otherwise. Or remove the dead flag and correct the doc.
- **Improved fix:** one shared fix across 01-beef/02-feedlot/03-dairy - give it a single
  owner; if gating is restored, also fold in the cash-clamp truncation and newest-death
  pricing recorded as NEW-01/NEW-02 in the beef report.
- **Positive regression:** flag unset + stale carcass → no `fines` entry, preview > 0.
- **Negative regression:** flag set + same carcass → exactly one keyed `fines` debit; a
  Night re-run adds nothing.

## F-02 — SCC decays without any paid treatment

- **Severity:** Low
- **Evidence class:** source-verified (needs runtime confirmation)
- **File/symbol:** `src/farmbench/engine/livestock-tick.ts:1020`
  (`scc = Math.max(80, Math.round(scc * (mastitis > 0 ? 1 : 0.75)))`)
- **Why it matters:** whenever the clinical `mastitis` counter is zero, herd SCC falls 25%
  per night with no treatment, culling, or vet cost. A past high-SCC episode can
  therefore recover grade for free, which weakens the prompt's N2 expectation that
  untreated mastitis/SCC persists and discounts the lot. (While `mastitis > 0` SCC is
  correctly held, so this only affects residual SCC after the counter clears.)
- **Re-verified (scope expanded):** the decay is exactly `scc = Math.max(80,
  Math.round(scc * (mastitis > 0 ? 1 : 0.75)))` at `livestock-tick.ts:1020`
  (source-verified). The same free recovery also happens at calving: `:1013-1017`
  sets `lactationDay = 0`, `mastitis = 0`, `scc = 80`, `missed = 0` with no treatment,
  vet fee or cull, so active clinical cases disappear at a birth as well as by decay.
- **Exact fix:** only decay residual SCC after a completed, paid treatment course (or
  let it decay toward a floor tied to persisted history), and record the decay basis so
  observation can disclose it.
- **Improved fix:** apply the same rule to the calving reset - keep the fresh-lactation
  baseline but carry unresolved mastitis cases (and a history floor) forward unless a
  paid `treat_mastitis` course cleared them; disclose the basis in `bulkTankObservation`.
  Regression risk: `milkOutletBlock` and `milkSettlementMultiplier` read the same SCC, so
  a test must assert the grade path moves with the persisted cases, not the reset.
- **Positive regression:** herd with residual SCC 400k, mastitis 0, no treatment for 5
  nights → grade does not silently return to premium; the readout discloses the residual.
- **Negative regression:** herd treated through `treat_mastitis` with a lapsed withdrawal
  → SCC decays as designed and the discount lifts.

## Enhancement pass summary

| ID | Original severity | Disposition | Note |
|---|---|---|---|
| F-01 | Medium | Confirmed | Shared with 01-beef and 02-feedlot F-01; one fix owner |
| F-02 | Low | Corrected | Scope expanded to the free calving reset at `livestock-tick.ts:1013-1017` |

Counts: confirmed 1 / corrected 1 / invalidated 0 / new 0. Runtime was not re-probed;
all dispositions are source-verified.
