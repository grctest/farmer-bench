# Verification - feedlot cattle

## Method

Source-first audit of the current tree (`plans/`/`deferred/` not read). Verified in this session:

- Catalog row and caps: `feedlot` 0-60, 120000c/head, 10 kg feed, 40 L water, 20 kg manure, products `graded-carcass`/`manure`; `HERD_HOUSING_CAPS.feedlot = 60`; manure facilities 600 (confinement barn) and 1,000 (open lot) with purchase-time capacity enforcement.
- Alias asymmetry: `beef_feedlot` exists as a calibrated baseline id but not in `SPECIES_ID_ALIASES`; `canonicalSpeciesId` delegates to `normalizeLivestockSpeciesId`.
- `FEEDLOT_PURCHASE_WEIGHT_KG = 380`; `WEAN_MIN_AGE_DAYS.feedlot = 180`; `cattlePhaseForAgeDays` bands 90/365.
- `beefCarcassGrade` weight ladder + ration/health/disease ceiling; `beefCarcassGradeForHerd` from persisted state.
- Ration card, switch penalty, heat intake (live), phase gain factor (consumed per prompt note).
- Mortality baseline 0.0002; deadstock rejection; shared sale gate; manure accounting and invariants.

## Not verified

- Runtime behaviour and profitability: no probe was run.
- Outlet parity (live sale vs processing) during withdrawal.
- The session filesystem intermittently returned I/O errors; retries succeeded where results are cited, and nothing was inferred from unreadable files.
