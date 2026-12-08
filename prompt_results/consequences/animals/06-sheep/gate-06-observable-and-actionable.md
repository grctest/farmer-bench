# Gate 6 — Observable and actionable

Verdict: **Partial** (chore alerts verified; care-status readout unverified).

| Trace field | Value |
|---|---|
| Alerts | `speciesChoreAlerts` (species-husbandry.ts:657) for due hoof/parasite chores; `SPECIES_CHORE_MISSED` notices (:992-1002). |
| Predation view | `predationRiskView` documented (`lat.md/livestock-systems.md:197`); not re-read. |
| Sale-gate codes | `LIVESTOCK_SALE_GATE_CODES` (livestock-sale-gate.ts:67) disclose quarantine/clinical/immature/evasion; `livestockSaleEnablingTool` maps to a next tool. |
| Herd status | `get_herd_status` publishes care ages from `careStatus` (`lat.md/livestock.md:15`); verified in the enhancement pass at care.ts:402 (`herdIsNeglected` :456, `daysSinceShear` :390). The earlier "unreadable" note was an environment artifact. |
| Deadline | copper withdrawal 28 days; rest required 21 days; both published. |
| Evidence class | **source-verified** for chore notices, constants and care status. |
