# Manure lagoon (`lagoon`) - individual-entity readiness audit

**Entity:** one `lagoon` manure storage facility (the largest overflow fine, construction-review threshold).
**Prompt:** `prompts/plan-prompt/manure-02-manure-lagoon.md`
**Repo:** `/workspace/farmer-bench` (TypeScript under `src/farmbench`).
**Evidence base:** current source, `lat.md/` design docs, committed tests as artifacts. No runtime probe was authorised or performed; runtime behaviour is "not re-probed".

**Persona record (declared, not executed):** seed `lagoon-audit-0`, ruleset `standard`, opening scenario `standard` with a herd, horizon 365 days plus a second season. The agent registers a lagoon, tracks mass and due dates, hauls or composts, returns nutrients and verifies the construction-review and MMP consequences. Recorded for reproducibility only.

## Overall verdict

**Partially functional.**

A lagoon is a priced, mass-balanced facility (`capacityKg x 0.8c`), filled nightly from the herd pool, fined 18,000c on overflow, drained by haul/compost/apply into gated land return, and its design capacity feeds the one AU authority behind the 500-AU MMP threshold and the 1,000-AU construction review, whose penalties post through the lending Night. It is not fully functional because the `manage_manure` provider schema omits most of the handler's required arguments, and ongoing overflow is fined only once per episode.

- **Technical support:** **Partially functional.**
- **Economic viability:** **Not established.** Registration is 0.8c/kg; return is nutrient mass plus avoided fines. No seed was run.

## Severity counts

**Critical 0 / High 1 / Medium 2 / Low 2** (5 findings; see `findings-and-fixes.md`).

## Stage matrix

| # | Stage | Verdict | Evidence class |
|---|---|---|---|
| 1 | Identity and registration | Fully functional | source-verified |
| 2 | Daily generation and storage dynamics | Fully functional | source-verified |
| 3 | Hauling, composting and land return | Partially functional | source-verified |
| 4 | Compliance and deadlines | Fully functional | source-verified |
| 5 | Application gates and setbacks | Fully functional | source-verified |
| 6 | Live path versus advisory | Fully functional | source-verified |
| 7 | Observation and alerts | Fully functional | source-verified |
| 8 | Failure modes and recovery | Fully functional | source-verified |
| 9 | Profit, invariants and repeatability | Partially functional | source-verified |

## Findings (summary)

1. **MNP-LAG-01 (High)** - `manage_manure`'s provider schema drops `kind`, `capacityKg`, `kg`, `distanceKm`, `feedstockKg` and `fieldId` because the description-based narrowing never sees them; register/haul/pile/apply cannot be expressed by a native caller from the advertised schema.
2. **MNP-LAG-02 (Medium)** - overflow is fined once per facility episode (mark clears only below 90% fill), so a lagoon left full is unpriced after the first 18,000c fine.
3. **MNP-LAG-03 (Medium)** - turn labour is reported as zero cost, deferred to the cure posting, and the same hours are charged as owner-hour capacity.
4. **MNP-LAG-04 (Low)** - overflowed mass is destroyed with only the flat fine: no pollution liability, no violation record, and the overflow notice has no enabling tool.
5. **MNP-LAG-05 (Low)** - the prompt premise that the three tables all load `lagoon` is stale; `MANURE_STORAGE_KINDS` is the per-kind authority, `WASTE_DUTY_REGULATIONS` is keyed by waste duty and `MANURE_PROFILE_BANDS` by species.

## Files

- `README.md`
- `stage-01-identity-and-registration.md` ... `stage-09-profit-invariants-repeatability.md`
- `findings-and-fixes.md`
- `verification.md`
