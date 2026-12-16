# Gate 2 - Immediate and stateful

Prompt `10-fish-pond` | Evidence: **source-verified**; no runtime probe.

Trace tuple:

- **Tool/action**: skip care, set ration `over`/`under`, curtail water.
- **Engine mutation**: `src/farmbench/engine/animal-enterprises.ts#advanceAquacultureNight`
  updates `healthPct` (+3 cared, -2 not, -3 over-ration, -resourceStress*5, -diseaseStress,
  clamped 30..100), `survivalPct` (floor 40), `fingerlings`, `growthDays` (0.5 for `under`),
  `waterShortagePct`, `waterDeliveredLToday`, `oxygenPct`, `diseasePressurePct`, structure
  `conditionPct`, and posts mortality disposal cents.
- **Persisted**: all pond fields plus structures and the ledger.
- **Observation**: water shortage, oxygen, disease, mortality, health and care notices.
- **Recovery**: paid care/aeration/treatment/repair.
- **Ledger/NAV**: disposal cost, feed cost, structure write-down.

Result: **PASS**.
