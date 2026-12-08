# Stage 8: Settlement and evidence

What is real: a seller shortfall posts a buyback payable and settles it to cash, schedules a lien, increments the default counter and lowers reputation (`marketing-contracts.ts:1289-1368`). The appeal handler, if reached, charges a 25,000c fee and restores standing/reputation (`market-channels.ts:257-365`).

What is cosmetic or unreachable: the 50% buyer-default haircut branch and its blacklist (`839-945`) cannot be entered; the 30-day collection delay never schedules anything (`909-929`); the appeal can never be granted because no buyer can be blacklisted (the evidence sources themselves are writable: `file_force_majeure` at `compliance.ts:805-861`, `complete_safety_inspection` at `labor.ts:2177-2214`).

So over a fixed-seed 365-day year the default-and-appeal value does **not** land in cash or buyer standing as advertised. Season-level behaviour is **not re-probed** (no harness run).
