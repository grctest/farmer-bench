# Reputation

Contractor standing is now writable and does change quoted capacity, but the effect is priority-only and capped by physical crew-days.

- **S** `src/farmbench/engine/contractor-capacity.ts#reputationAdjustedContractorCapacityPct` (`:483`) applies `0.8 + score/250` (neutral 50 → 1.0), clamped to 0–100; `#contractorAdjustedRemainingPct` (`:424`) combines it with agent bookings; `#bookContractor` (`:372–379`) caps the adjusted headcount at the physically free crew-days so offers or standing cannot create crews.
- **S** writers exist: `src/farmbench/tools/registry/machinery.ts#hire_contractor` calls `adjustReputation(state, COUNTERPARTY.contractor, +2, 'contractor job honoured')` at `:2997`, and `src/farmbench/engine/coop-system.ts#settleBookingForfeiture` docks −3 at `:553`. `src/farmbench/engine/reputation.ts#adjustReputation`, `#reputationPriceMultiplier`, `#reputationTermsMultiplier` and `src/farmbench/tools/registry/community.ts#get_reputation` supply the published score view.
- **R** the opening market view reported `contractorScore:50`; `get_reputation` reads the same counterparty score. Direct engine probe of `reputationAdjustedContractorCapacityPct(100, score)` gives 80% at score 0, 100% at 50, 100% at 85 (clamped) — i.e. standing can *reduce* capacity for distrusted farms but never increase it above the physical pool.
- **STALE** "no public path changes contractor reputation" is fixed: completion and cancellation both write it. Residual concern is disclosure: neither `get_reputation` nor the market view explains *why* the score moved (finding CG-5, Low).

Verdict: reputation affects capacity and is writable; it remains a priority signal by design, not extra headcount.
