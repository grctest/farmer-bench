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
- **Exact fix:** guard the `lifecycle-night.ts` call on the persisted flag, publishing
  `disposalCompoundingPreview` otherwise. Or remove the dead flag and correct the doc.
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
- **Exact fix:** only decay residual SCC after a completed, paid treatment course (or
  let it decay toward a floor tied to persisted history), and record the decay basis so
  observation can disclose it.
- **Positive regression:** herd with residual SCC 400k, mastitis 0, no treatment for 5
  nights → grade does not silently return to premium; the readout discloses the residual.
- **Negative regression:** herd treated through `treat_mastitis` with a lapsed withdrawal
  → SCC decays as designed and the discount lifts.
