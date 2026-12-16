# Prompt update log - PU53

- prompts/scenario-prompts/45-maintenance-shop-farmer.md | changed | marked absent lat.md map docs; MSH-12 machine-fire write now resolved, added still-open MSH-16 (repair basis), MSH-14 (job pruning), MSH-13 (schema), stale service downtime and pivot-fire structure write
- prompts/scenario-prompts/46-worker-safety-ppe-farmer.md | changed | marked absent lat.md map docs; WSP-7 moved to resolved (safety_training/buy_ppe levers exist), noted WS-03 schema narrowing and WS-04 missing injury/claims readout
- prompts/scenario-prompts/47-breeding-genetics-farmer.md | changed | marked absent lat.md map docs; BG-16 now resolved (enablingTool present), replaced BG-07 with still-open F-BG-09 embryo-donor stamp leak
- prompts/scenario-prompts/48-preventive-herd-health-farmer.md | changed | marked absent lat.md map docs; all cited symbols exist, PHH-8/PHH-11 remain open
- prompts/scenario-prompts/49-ration-fcr-farmer.md | changed | marked absent lat.md map docs; RF-03 restated - only two feed SKUs have composition profiles
- prompts/scenario-prompts/50-welfare-premium-farmer.md | changed | marked absent lat.md map docs; WP-03 resolved (single WELFARE_MINIMUM_STANDARD floor), noted WP-08 bedding staleness
- prompts/scenario-prompts/51-tax-aware-farmer.md | changed | marked absent lat.md map docs; TAX-01 stale - `set_tax_election` is now public, narrowed the remaining ignored-args gap
- prompts/scenario-prompts/52-manure-nutrient-plan-farmer.md | changed | marked absent lat.md map docs; MF-01 restated (status grace 0 vs Night grace 30), MF-03 narrowed (rate/cap ignored, daysLate still caller-supplied)
- prompts/scenario-prompts/53-biosecurity-disease-farmer.md | changed | marked absent lat.md map docs; BF-02 now resolved (movement handler fines at evasion time), noted unresolved premises-distance radius for non-poultry herds
- prompts/scenario-prompts/54-herd-work-day-farmer.md | changed | marked absent lat.md map docs; added resolved HWD-05 (session pruning), HW-01/HW-02 remain open
- prompts/scenario-prompts/55-crew-development-farmer.md | changed | marked absent lat.md map docs; CW-01 now resolved (`setSpendLimit` enforces MAX_SPEND_AUTHORITY_CENTS), CW-02 remains open
- prompts/scenario-prompts/56-variety-selection-farmer.md | changed | marked absent lat.md map docs; VS-02 resolved (auto-binding), VS-01 narrowed - `get_variety_ranking` now takes `fieldId`, but rankVarieties persists no decision
