# Findings and fixes — cut-flower farmer

Setup: seed 42 · current ruleset · standard diversified farm · 365 days · runtime **not re-probed**.
Counts: Critical 0 · High 0 · Medium 3 · Low 4.

---

## FF-01 (Medium, source-verified) — No separate flower NAV line
- **File/symbol:** `src/farmbench/engine/state/nav.ts#detailedNavSync` → `src/farmbench/engine/scoring.ts#computeDetailedNav` / `#navCore`.
- **Why:** flower bunch lots and the flower cooler fold into generic `inventory`/`structures` slices. There is no `flowers` line, so an operator cannot see the enterprise's net contribution or compare holding vs sale.
- **Exact fix:** add a `flowers` slice in `computeDetailedNav` keyed off `isFlowerLot` (`flower-contract.ts`) and a cooler structure tag, reconciled into the existing total (no double count).
- **Positive regression:** a held bunch lot of N bunches at price P appears once in the flowers slice and the total equals the sum of slices.
- **Negative regression:** a grain lot and the cooler energy liability must not appear in the flowers slice; total unchanged from before the change.

## FF-02 (Medium, source-verified) — Cut labour silently falls back to a cash debit
- **File/symbol:** `src/farmbench/engine/crop-completion.ts:1595-1626` (around `applyFlowerHarvestCompletion`), with `src/farmbench/engine/labor.ts#postFlowerCutLabour`.
- **Why:** when `postFlowerCutLabour` returns a `reason` (no employed worker, missing `cut_gloves` PPE, or shift cap exceeded), the code posts a `labor` debit / `cash` credit of `cutLabourCents` anyway. The cut succeeds without the labour preconditions, and the reason is never surfaced.
- **Exact fix:** treat a non-empty `reason` as a queue/reject: return the order to `queued` with `pausedReason` and an enabling tool (`hire_worker`/`buy_ppe`) instead of posting a synthetic ledger entry.
- **Positive regression:** harvest with no employed worker queues the order and charges nothing.
- **Negative regression:** harvest with an employed, PPE-stocked worker posts exactly one labour line (no double charge).

## FF-03 (Medium, source-verified) — Every flower cut is gated on a serviceable cooler
- **File/symbol:** `src/farmbench/engine/crop-completion.ts:1445-1477`, `src/farmbench/engine/infrastructure-assets.ts#flowerCoolingGate`.
- **Why:** a cut cannot settle without a cooler even for cull-bound or immediate-sale bunches; the work order is queued and the stand kept. This makes a 400,000c asset a hard prerequisite for the first cut.
- **Exact fix:** allow completion with `holdingMode: 'no_cooler'` (accelerated `advanceFlowerQuality` decay) when no cooler exists, or explicitly document the cooler as a required establishment cost in the crop guide.
- **Positive regression:** first cut with no cooler mints a lot flagged `holdingMode: no_cooler` and decays faster.
- **Negative regression:** a held lot in a serviceable cooler still uses 3.5 C / 92.5% RH.

## FF-04 (Low, source-verified) — `holdFlowers` never persists `holdingMode`
- **File/symbol:** `src/farmbench/tools/registry/storage.ts#holdFlowers:1348-1390`; consumer `src/farmbench/engine/crop-quality.ts:1259-1264`.
- **Why:** the persisted `storageQuality` has no `holdingMode`; Night re-derives it from cooler condition. Works for held lots, but the sale/observation record cannot state the mode the lot was held under.
- **Exact fix:** write `holdingMode: 'cooler'` into `storageQuality` in `holdFlowers` and have `advanceFlowerQuality` prefer the persisted value.
- **Positive regression:** held lot readout reports `holdingMode: cooler`.
- **Negative regression:** a failed cooler still forces `no_cooler` decay despite the persisted label.

## FF-05 (Low, source-verified) — Per-bunch florist premium stored in `premiumCentsPerBu`
- **File/symbol:** `src/farmbench/engine/specialty-contracts.ts:1019-1021` (`premiumCentsPerBu: 18`, `unit: FLOWER_SALE_UNIT`).
- **Why:** the field name says bushel while the florist programme is bunch-denominated; readers can mis-scale the premium.
- **Exact fix:** rename to `premiumCentsPerUnit` (or add a unit-typed premium) and update `specialtyProgrammePremiumCentsPerBu` consumers.
- **Positive regression:** florist settlement pays 18c/bunch.
- **Negative regression:** a legacy bushel programme still pays its per-bushel premium unchanged.

## FF-06 (Low, source-verified) — Final-cut history assumes uniform per-cut yield
- **File/symbol:** `src/farmbench/engine/crop-completion.ts:1570` (`harvestedYieldPerAcre * cutsThisYear`).
- **Why:** each non-final cut resets the stand to full quality, so per-cut yields are effectively equal, but the history multiplies the *final* cut's yield by the cut count rather than summing actual cut yields. A late-season degraded final cut understates cumulative history.
- **Exact fix:** accumulate the persisted per-cut bunch yield in `flowerCutting` and write the sum to history.
- **Positive regression:** three cuts with recorded yields 100/100/80 write 280, not 240.
- **Negative regression:** a single-cut stand writes its one yield unchanged.

## FF-07 (Low, source-verified) — `hold_flowers` enabling alias points at `hold_produce`
- **File/symbol:** `src/farmbench/engine/enabling-tool-aliases.ts:4`.
- **Why:** an agent told to use `hold_flowers` may be redirected to `hold_produce`, which does not enforce the flower cooler/grade contract.
- **Exact fix:** map `hold_flowers` to itself and list `hold_produce` only for non-ornamental lots.
- **Positive regression:** flower alert surfaces `hold_flowers`.
- **Negative regression:** produce alert still surfaces `hold_produce`.

---

## Confirmed resolved (not re-reported as open)
- **AUD-02:** flower heat rule and branch now exist (`timing-curves.ts:682-695`, `crop-zones.ts:1507-1509`, `flower-quality.ts:59-66`).
- **AUD-01 / FF-03 cull outlet / FF-04 cooler gate / AUD-03 standing / HI-04 transplants:** confirmed at current owners (`flower-contract.ts`, `markets.json:117-132`, `infrastructure-assets.ts#flowerCoolingGate`, `buyer-standing.ts#buyerStandingBlock`, `transplants.ts#TRANSPLANT_CROPS`).
