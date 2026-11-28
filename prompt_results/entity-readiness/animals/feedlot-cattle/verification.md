# Verification — feedlot cattle

Seed/ruleset/scenario/horizon: not pinned by a runtime run; no fixed-seed dispatcher probe was performed. All conclusions are source-verified; `bun test` and the full check chain were not run.

Source arithmetic: `cattlePhaseForAgeDays` starter ≤90 d, grower ≤365 d, finisher >365 d (`livestock-ration.ts:129-136`); a 180-day finish beginning around weaning sits mostly in starter/grower, so the `FEEDLOT_PURCHASE_WEIGHT_KG = 380` placement and the phase-gain seam matter (`livestock-growth.ts:40-45`).

Method: registry/provider surface → `availableToolsForState` → `invokeTool` → handler → engine mutation → Night tick → observation → ledger/scoring → invariants; caller search for each named helper.

Source can prove: catalog identity/caps (`feedlot` 0–60, 120000¢; `HERD_CAPACITY_CAPS.feedlot=60`), ration (`SPECIES_RATIONS:73-77`), phase gain factors and their callers, grade ladder and caller-arg isolation, 380→650 kg/180 d/FCR 6 curve (`livestock-growth.ts:63-74`). It cannot prove dispatcher success, cash ranking by grade, or pen profitability.

Severity rule: Critical/High/Medium/Low; regression scenarios in `findings-and-fixes.md`.
