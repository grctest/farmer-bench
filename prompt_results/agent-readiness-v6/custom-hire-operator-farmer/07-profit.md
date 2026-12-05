# Stage 7 — Profit (365-day service year)

Horizon 365 days; seed/ruleset/scenario: **not re-probed**. Evidence: **source-verified arithmetic** + **committed-artifact** reference. No runtime claim.

## Arithmetic bounds (source-derived)

- Published neighbour offers: rate 4,000–5,500¢, units 2–4 ⇒ gross 8,000–22,000¢ per offer, truncated per job to the phase cap (morning 6,000¢ / afternoon 9,000¢ / evening 4,500¢ / night→evening mapping in accept). One-time per offerId; offer count = farm/coop neighbours (plus caller-posted offers, F26-05).
- Ceilings: season cap 4,000,000¢ **per revenue path** (accept-path season tracked in `customJobMarket`; record-path in `extendedSystems.ancillary`) — combined source-level ceiling 8,000,000¢/year before costs if both paths are maxed, plus wage-only draws share the record-path ledger.
- Costs on the accept path: **zero charged** (no fuel/labour/wear/travel entries). On the record path: only caller-supplied costs (default 0). Machinery capital (buy/lease), Night maintenance, repairs, fuel burn (`machineFuelBurnL` at work-order completion), and contractor booking debits are real ledger costs elsewhere, but none are attributed to an accepted custom job.
- Repeatability: a second *offer* can settle the same way (each offerId once); a second *cycle of the same offer* cannot (`ALREADY_ACCEPTED`). Posted offers can be re-keyed with different rate/units to mint new offer ids (F26-05).

## Not proven

- No persona-specific 365-day service-year run (seed/ruleset/scenario) is recorded in source/docs. The published reference year is a generic crop/layer script, unprofitable seeds 1–3 (**committed-artifact**, `README.md`), and now books wage-only ancillary income in the scripted driver (`CHANGELOG.md`) — neither establishes custom-hire profitability.
- Because the dominant revenue path charges no direct costs and requires no work, any source-only "profit" from `accept_custom_job` is an artefact of missing cost/work gates, not evidence of a viable service business. With evidence-gated work (record path) the margin helper exists (`customWorkMarginCents`) but costs remain caller-reported.

## Verdict

- Technical support: **Partially functional** (Stages 1–6).
- Economic viability: **Not verifiable.** Caps bound gross service income to at most the phase/season ceilings above; whether a recorded year repays machinery, fuel, upkeep, travel, labour, cancellations (25% forfeitures), and late liabilities cannot be established source-only, and the accept path's cost-free revenue makes naive profit arithmetic meaningless.
