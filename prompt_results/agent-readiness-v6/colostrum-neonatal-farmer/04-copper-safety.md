# 04 — Copper safety

Trace sheep dosing from `mineral-mix` vs `sheep-mineral`, toxicity outcomes, vet
cost, deaths, disease introduction and the withdrawal gate.

Evidence class: **source-verified**; direct helper check on
`assessCopperPoisoning` + `applyCopperPoisoning` for an individual-detail flock.
Committed test: `tests/unit/engine/chunk-t6-copper.test.ts`.

## Gate matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | `manage_livestock` actions `minerals` (dose) and `assess_copper_risk`/`copper_risk` (risk read) | `registry-livestock-followups.ts:692 / 1291` — source-verified |
| Reachable | needs a `mineral-mix` (or `sheep-mineral`) kg lot; `mineralsFollowup` line | source-verified |
| Executed | `assessCopperPoisoning` (`livestock-nutrition.ts:558`) → `applyCopperPoisoning` (`:781`); ledger vet bill; `COPPER_TOXICITY` informational code | source-verified |
| Effective | head loss, health penalty, per-head SEIR `diseaseId`, withdrawal stamps, `copperDoseStamps`; clean `sheep-mineral` produces no risk | source-verified |
| Observable | `get_herd_status.withdrawal`, observation `mineral.copper` block, `mineral:copper` / `copper-inventory` alerts | `observe-alerts.ts:~3609`, `:3639` — source-verified |
| **Withdrawal gate** | herd-level `treatment` gates block; **per-head (individual-detail) withdrawal is NOT seen by the herd-level product gates** | **CN-G** — source-verified |
| Settled | vet cost `5,000 + 750 × head` posted `veterinary` debit / `cash` credit; deaths reduce head and value | source-verified |
| Recoverable | dose is committable (not refused); risk readout recommends `sheep-mineral` | source-verified |
| Repeatable | nightly dedupe stamp `lotId:yearIndex-day`, retained 16 | source-verified |

## Trace

- **Species/product gate (`assessCopperPoisoning`, `:558`):** only `sheep` is
  `sensitive` (`copperSpeciesTolerance`, `:125`); the product must carry
  `copperMgPerKg > 0` and its `speciesScope` must exclude sheep. `mineral-mix` has
  160 mg Cu/kg; `sheep-mineral` is copper-free.
- **Dose maths:** `doseMgPerHead = qtyKg × Cu/kg / head`;
  `severity = clamp(dose/50)`; `deaths = floor(head × severity × 0.2)`;
  `healthPenalty = 6 + 22 × severity`; `infected = round(min(head,100) ×
  severity × 0.5)`; `withdrawal = 28 days = 112 ticks`; `vetCost = 5,000 + 750×head`.
- **`applyCopperPoisoning` (`:781`):**
  - **Herd detail (no individuals):** `head -= deaths`, `valueCents` prorated,
    health penalised, and a herd-level `recordTreatment(herd.id,
    'copper_toxicity:<sev>:<kg>:sheep-mismatch', tick, 112, undefined,
    'copper-<kg>kg')` is appended (`:810`). That treatment is what
    `herdWithdrawalActive`/`matchingWithdrawalActive` and the product sale gates
    read.
  - **Individual detail:** stamps up to `COPPER_DOSING_PER_HEAD_CAP = 100`
    individuals with `diseaseId`, `withdrawalUntilYearIndex/Day` (+28 d) and
    `healthStatus`, marks dead ones `status:'dead'`; sets `copperAttributionCapped`
    and returns `attributionDisclosure`. It does **not** append a herd-level
    treatment.
  - `applyCopperPoisoning` never consumes `herd.minerals.inventoryKg` itself; the
    lot was already consumed by `mineralsFollowup`.
- **Handler settlement (`mineralsFollowup`, `:692`):** posts the vet bill
  `veterinary` debit / `cash` credit, records a chain audit, and returns
  `code:'COPPER_TOXICITY'` (informational, still charged as a direct chore).
- **Night path (`applyNightlyCopperDose`, `:926`; called `livestock-tick.ts:1969`):**
  re-assesses from the persisted feed lot + `herd.minerals.inventoryKg`, deduped by
  `copperDoseStampKey(lotId, yearIndex, day)`.
- **Sale gate (`livestockSaleGate`, `:494`; `saleGateForHerd`):** calls
  `saleGateForHerd(herd, herd.treatments, currentTick, animalIds)` which also reads
  per-head `checkAnimalSaleAllowed` — so the live-animal sale path does block
  individual withdrawal (helper-confirmed). **But** `herdWithdrawalActive`
  (`food-safety.ts:59`), `matchingWithdrawalActive` (`:97`), `lotWithdrawalProbe`
  (`:188`), `value-added-processing.ts` and `get_herd_status.withdrawal`
  all read only `herd.treatments`.
- **Invariants:** `copperDoseStamps` bounded/unique (`invariants-livestock.ts:167`);
  `copperAttributionCapped` is a boolean seam; `withdrawalUntil*` on animals is not
  validated.

## Outcome

Herd-detail copper handling is functional end-to-end. **Individual-detail copper
dosing (the default `resolveLivestockDetail` = `individual`) leaves the withdrawal
gate blind to the dose at the product/lot outlet and in the status readout**
(CN-G, High). The nightly path re-assesses from the entire stored
`herd.minerals.inventoryKg` without consuming it; this is dedupe-bounded per
lot-day but worth a regression (CN-O, Low).

Open findings: CN-G (High), CN-O (Low).
