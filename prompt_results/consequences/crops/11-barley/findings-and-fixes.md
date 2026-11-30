# Findings and fixes — barley

## Severity-ranked findings

### F-BA-01 — High — Germination-loss consumer missing for overheated/wet barley
- File/symbol: `src/farmbench/engine/crop-quality.ts#germinationDecayPctPer30Days` (helper exists; only generic consumer at line ~1985, no barley-malting wiring).
- Caller chain: storage → generic decay shown in grade math; malting gate (`maltingBarleyQuality`) does not consume germination on current reading.
- Persisted before/after: germination pct decays in math but malting refusal does not key on it for barley lots.
- Ledger/NAV effect: overheated lots may keep malting value they should lose; NAV overstated.
- Evidence class: source-verified.
- Fix: thread persisted germination pct into `maltingBarleyQuality` (fail below malting threshold) and persist it on the lot.
- Positive regression (P): dry/aerate correctly → germination held → malting kept at real fuel cost; assert germination, grade, NAV.
- Negative regression (N): overheat + wet hold → germination loss forces feed at every outlet; assert identical refusal at `coop_contract`, `spot_elevator`, `feed_mill`.

### F-BA-02 — High — DON lot-level refusal wiring incomplete (generic risk, no barley matrix)
- File/symbol: `src/farmbench/engine/crop-quality.ts#donAdjustedMycotoxinRisk` (generic risk; no barley-explicit refusal matrix).
- Caller chain: risk → grade math → `settledLotPriceCents` → `buildSettlementTicket`.
- Persisted before/after: DON suspicion docks generically; barley malting refusal threshold not persisted.
- Ledger/NAV effect: DON lots may be docked but not refused as malting requires.
- Evidence class: source-verified.
- Fix: add a barley-explicit DON refusal matrix (risk threshold → forced feed/sample) consumed by the malting gate before settlement.
- Positive regression (P): clean rotation + timely fungicide → low risk → malting kept; assert risk, grade, spray cost.
- Negative regression (N): cereal predecessor + skipped spray + wet bin → DON refusal at every outlet; assert ticket cents.

### F-BA-03 — Medium — Heading-fungicide timing not barley-bound
- File/symbol: `src/farmbench/engine/pests.ts#diseaseInfectionPressure` (generic; no barley heading-window alert).
- Caller chain: pressure → `observe-alerts` (generic) → completion grade.
- Persisted before/after: pressure persists; window urgency not persisted.
- Ledger/NAV effect: none direct; mistimed spray risk.
- Evidence class: source-verified.
- Fix: add a barley-bound heading-spray deadline alert naming field id and enabling spray tool.
- Positive regression (P): timely heading spray → lower pressure → malting kept; assert pressure, grade, cost.
- Negative regression (N): skip window → full pressure penalty; assert grade dock.

### F-BA-04 — Low — Straw/stubble legacy lacks an explicit carry alert
- File/symbol: `src/farmbench/engine/timing-curves.ts#MULCH_BONUS_CROPS` (effect exists; carry alert missing).
- Caller chain: harvest → residue state → next-season soil state.
- Evidence class: source-verified.
- Fix: surface stubble/straw/mulch-bonus carry state in `observe-alerts`.
- Positive regression (P): straw managed → bonus visible; assert soil state.
- Negative regression (N): residue ignored → legacy persists visibly; assert carry state.

## Resolved since prior audit

- Prior BA-H3 (protein-band discrepancy): **resolved in favor of source** — 9–12.5% band confirmed at `maltingBarleyQuality` call context in `crop-completion-harvest.ts` and `crop-nutrients.ts`; plan-stated 11.5–13.5% treated as drift.
- Prior BA-L1 (severe 15% gate generic logic): **confirmed live-generic** — severe-gate pricing flows through the single `settledLotPriceCents` path; barley-explicit matrix remains F-BA-02 scope.
- Prior BA-M1/M2 (fungicide timing, straw legacy): **still open** — carried as F-BA-03/F-BA-04.

## Verified as current (not findings)

- Catalog windows/GDD/flags match `src/farmbench/catalog/data/crops/barley.json`.
- `barleyProteinPctFromNitrogen` live in `crop-completion-harvest.ts`, `crop-operations.ts`, `observability.ts`.
- `maltingBarleyQuality` live in `crop-completion-harvest.ts`.
- `rotationPathogenPressure`, `grainGradeAfterStorageDays`, `binMixingSpoilageShare`, `siloHeatingRisk`, `GRADE_DISCOUNTS` → `settledLotPriceCents` → `buildSettlementTicket` all live.
