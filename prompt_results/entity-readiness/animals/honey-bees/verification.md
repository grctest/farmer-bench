# Verification - honey bees

## Method

Source-first audit of the current tree. Verified in this session:

- `buyLivestock` rejects `bees` with `USE_APIARY_TOOL` and points at `manage_bees action=establish`.
- `src/farmbench/catalog/data/apiary/apiary.json`: max 30 colonies, 25,000c hive value, population 20,000, health 80, mite 0.1, nectar 60-240 at 0.08 kg/day, mite growth 0.001, mortality 0.0005, winter feed 15 kg, treatment day 42, withdrawal 14 days.
- Varroa peak day 190 and brood spread constants (`src/farmbench/engine/apiary-quality.ts`); `WINTER_RISK_MITE_THRESHOLD`, starvation penalty/grace, pollination sensitivity table, settlement risk factors (`src/farmbench/engine/bees.ts`).
- `honeyTradeBlocked` shared by honey outlets; evening-phase harvest; `splitGate`; `NON_ANIMAL_LIVESTOCK_PRODUCTS`; `APIARY_CHORE_PHASE_CAP`.
- Scoring sums colony `valueCents`.

## Not verified

- Exact honey-grade thresholds (HB-F02) and pollination weights (HB-F03).
- Any runtime or economic outcome (no probe).
- The session filesystem intermittently returned I/O errors; retries succeeded where results are cited and nothing was inferred from unreadable files.
