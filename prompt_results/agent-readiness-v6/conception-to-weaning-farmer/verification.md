# Verification

## Method

- Source-first audit of `/workspace/farmer-bench/src/farmbench` on
  2026-12-13, grounded in the non-test `lat.md/` sections named by the prompt,
  `README.md` and `CHANGELOG.md`.
- Claims are labelled **source-verified**, **committed-artifact**,
  **runtime-probed** or **historical**. This audit used source-verified only.
- Prior notes were leads: C-01 and C-02 were re-derived at current symbols.

## Fixed setup

Seed 42, standard ruleset, standard opening scenario, 365-day horizon. No run
was made.

## What was checked

- Exposure/availability for `get_herd_status`, `manage_livestock`
  (inspect/breed/assist_birth/colostrum/wean/sell), `give_colostrum`,
  `growth_curve`, reserves, `schedule_sync_protocol`, `sell_product`,
  `send_to_processing`.
- `breedingReady`, `BREEDING_WINDOWS`, `advanceGestation`,
  `advanceHerdGestation`, `gestationLossProbability`, `thiConceptionPenalty`,
  `dystociaRisk`, `assistBirthLivestock`, `recordHerdBirth`, `colostrumStatus`,
  `colostrumMortalityInputs`, `giveColostrum`, `dailyMortality`,
  `mortalityCheck`, `weanFollowup`, `livestockSaleGate`,
  `livestockNavValueCents`.
- Every caller of `mortalityCheck`, `dailyMortality`, `weanedHead` writers and
  the gestation Night path.

## What was not done

- No dispatcher probe, app run, live model provider, full test suite or check
  chain (`RULES.md`), so no runtime success is claimed.
- No season was run, so profitability is not established.

## Environment

Workspace readable throughout; no EIO encountered on this target.
