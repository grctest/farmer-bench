# Stage 2 - Programme terms

- Status: **works**.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` (667-1029), `#specialtyProgrammeTerms` (1032), `#FLORIST_PROGRAMME_ID` (564), `#isFloristProgramme` (568), `#specialtyProgrammeUnit` (1058), `#specialtyProgrammeDeliverySlots` (1069), `#specialtyProgrammeRecurring` (1080), tool callers `markets-specialty.ts:413`, `:582`, `:796`, `:1019`, `:1868`.

## What works

- The terms are the single catalog-style authority, not a copied constant: the tool imports `specialtyProgrammeTerms` and indexes the published array at signing, settlement, terms read, document checks and the tool summary.
- The florist row (`florist_recurring`) has real terms: documents `grade_certificate`, `variety_record`, `delivery_slot`, `cool_holding_log`; per-bunch premium 18; delivery day 160; slots morning/afternoon; `recurring: true`; shortfall 15 c/bunch; allowed crops `cut_flowers`/`sunflower_flowers`; unit `bunch`.
- Helpers (`specialtyProgrammeUnit/DeliverySlots/Recurring/PremiumCentsPerBu/AcceptsCrop`) all read the same array.

## What is broken

The premium field is still named `premiumCentsPerBu` for a per-bunch programme, and `specialtyProgrammePremiumCentsPerBu` is divided by bushel weight only for oilseed lots; the naming invites a bushel/flower unit mistake.

## Fix

Rename the field to `premiumCentsPerUnit` with the unit beside it, or add a typed `premiumUnit`.
