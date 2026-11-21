# Stage 6 — Depopulation

**Intended behavior.** `lat.md/livestock-systems#Movement, processing, and reportables` says `orderStandstill` and `depopulationPlan` apply `DEPOPULATION_INDEMNITY_RATE`; `lat.md/finance#Ledger` requires every money movement to be a balanced posting and `lat.md/finance-night#Transfers and compliance` shows government/relief money settling through Night. The officer should depopulate only under an active notifiable standstill and receive a policy indemnity.

**What works now.**

- `depopulationPlan` is real and gated: it refuses unless `standstillStatus(herd).active && .reportable` and a non-empty reason is given, caps head at `herd.head`, prorates `valueRemovedCents` from `herd.valueCents`, and returns `indemnityCents` (`src/farmbench/engine/livestock-reportable.ts#depopulationPlan:139-183`). Seed-1 no-standstill depopulation correctly returned `VALIDATION_ERROR` with "depopulation requires an active reportable-disease standstill".
- Settlement is real double-entry: `depopulateFollowup` removes head (or splices the herd at zero), reduces `valueCents`, posts `cash` debit / `gov_payments` credit, and refreshes `finance.cashCents` from `accountBalanceCents` (`src/farmbench/tools/livestock/registry-livestock-followups.ts#depopulateFollowup:401-467`). Seed-1 with the default rate removed 8000 cents of value and added exactly 4000 cents cash; with `indemnityRate=1` it removed 10435 cents and added 10435 cents cash. Both postings balance and the next `end_phase` succeeds.

**What is broken or missing now.**

- The indemnity rate is **caller-trusted**. `depopulateFollowup` passes `indemnityRate` straight from tool args (`:390-393`) and `depopulationPlan` clamps it to `[0,1]` and multiplies value (`:173-179`). The published `DEPOPULATION_INDEMNITY_RATE = 0.5` constant (`src/farmbench/engine/livestock-reportable.ts:32`) is **not used** by `depopulationPlan` — default 0.5 is a literal. An agent can therefore recover 100% of herd value, turning a forced cull into a profit center (BIOS-4, verified).
- Indemnity eligibility depends on the disjoint reportable taxonomy, so a natural outbreak that killed the herd cannot be indemnified at all; the agent must first self-report a notifiable pathogen (BIOS-2).
- The depopulation notice id `NOTICE-DEPOP-${herdId}-${yearIndex}-${day}` (`:448`) has the same deterministic-id hazard as the standstill notice; two depopulations on the same herd/day would crash the next tick (BIOS-1 class).

**Exact fixes.**

1. Remove the `indemnityRate` argument from the tool and from `DepopulationInput`; compute `indemnityCents = valueRemovedCents * DEPOPULATION_INDEMNITY_RATE` using the published constant in `src/farmbench/engine/livestock-reportable.ts#depopulationPlan`. If a future policy needs per-outbreak rates, derive them from catalog/government data, never from caller input.
2. Optionally cap indemnity by a state-backed available indemnity pool before posting, so a large herd cannot mint unlimited `gov_payments` cash.
3. Use `uniqueNoticeId` for the depopulation notice (`src/farmbench/tools/livestock/registry-livestock-followups.ts:448`), and let natural notifiable-equivalent outbreaks qualify for indemnity (BIOS-2 fix).
