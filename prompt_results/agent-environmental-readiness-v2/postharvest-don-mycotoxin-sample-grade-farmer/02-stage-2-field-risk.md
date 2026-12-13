# Stage 2 - Field risk

Stage question: does a head-blight-timing adjustment from the growing season persist onto the harvested lot?

## What works

- The Fusarium head-blight window is real and state-derived: pressure is the persisted humidity/leaf-wetness truth times the stand's infection pressure, adjusted by whether a fungicide covered the head window (`src/farmbench/engine/crop-completion-harvest.ts:950-978`; `src/farmbench/engine/crop-quality.ts#fusariumTimingAdjustment`).
- For barley, the resolved pressure is persisted as `donRiskPct = round(diseasePressure * 100)` and an unsprayed high-pressure window sets `fusariumRejected` (`src/farmbench/engine/crop-completion-harvest.ts:974-980`, `1075`, `1326-1327`). It rides the lot through haul (`src/farmbench/engine/harvest.ts:936`; `src/farmbench/engine/crop-haul.ts:619`).
- The persisted value composes into every index read through `donAdjustedMycotoxinRisk` (floor semantics), so a cool dry bin cannot hide a field risk (`src/farmbench/engine/crop-quality.ts:1877-1892`; `src/farmbench/engine/drying.ts:1331-1374`, `1274-1298`).
- Malting barley pricing reads the same risk: `MALTING_DON_REJECT_RISK_PCT` = 50 refuses the malting claim (`src/farmbench/engine/crop-quality.ts:1868`, `1914-1922`, `2315-2320`).

## What is broken or missing for an AI agent

- **Wheat has field risk only on the zoned harvest path.** The whole-field harvest computes the same Fusarium timing for wheat (`diseaseGrade`, `diseaseFactor`) but stamps `donRiskPct` only inside `if (crop.id === 'barley')` (`src/farmbench/engine/crop-completion-harvest.ts:966-980`). The zoned commit stamps `donRiskPct` for `winter_wheat` and `barley` alike (`src/farmbench/engine/crop-zone-commit.ts:472-533`, `1092-1094`). The same wheat crop therefore carries a DON floor into storage when harvested in zones and none when harvested whole-field (F63-4).
- **No field DON for corn.** The modeled pest is `fusarium_head_blight` (`src/farmbench/engine/pests.ts:407-410`), so the omission for corn may be intentional host scoping, but an agent instructed to run a "mycotoxin-susceptible grain enterprise" that picks corn gets only the storage-composition half of the lens; the README/ledger should say which crops carry a field DON stamp.
- **The persisted DON is invisible to the agent** after harvest: no readout publishes `donRiskPct` (F63-7), so the agent cannot tell that the malting refusal or the sample cap came from the field rather than the bin.

## Verdict

Real for barley; inconsistent for wheat between whole-field and zoned settlement; absent for corn. The adjustment does persist onto the lot wherever it is stamped.
