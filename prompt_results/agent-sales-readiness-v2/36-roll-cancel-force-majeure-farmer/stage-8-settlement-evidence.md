# Stage 8: Settlement and evidence

Roll: the published roll fee leaves cash immediately (`advanced-systems.ts:1103-1129`) and the contract is re-priced, so the economic effect is real.

Cancel: the net of buyback and fee is posted to cash (`1394-1434`). The fee is embedded in the net rather than a separate line, so it is not independently observable in the ledger.

Force majeure: relief is gated on evidence that `file_force_majeure` (`compliance.ts:805-861`) or `complete_safety_inspection` (`labor.ts:2177-2214`) can produce; the fee is posted at delivery (`marketing-contracts.ts:1010-1062`), which is a real cash cost but a deferred one. F36-1 is invalidated.

No fixed-seed 365-day run was executed. The season-level outcome is **not re-probed**.
