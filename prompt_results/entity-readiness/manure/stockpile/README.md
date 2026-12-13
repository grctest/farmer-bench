# Manure stockpile (`stockpile`) - individual-entity readiness audit

**Entity:** one `stockpile` manure storage facility (solid stockpile, the cheapest capacity and smallest overflow fine).
**Prompt:** `prompts/plan-prompt/manure-03-manure-stockpile.md`
**Repo:** `/workspace/farmer-bench` (TypeScript under `src/farmbench`).
**Evidence base:** current source, `lat.md/` design docs, committed tests as artifacts. No runtime probe was authorised or performed; runtime behaviour is "not re-probed".

**Persona record (declared, not executed):** seed `stockpile-audit-0`, ruleset `standard`, opening scenario `standard` with a herd, horizon 365 days plus a second season. The agent registers a stockpile, tracks mass, hauls or composts, spreads through the gated application path and verifies costs and penalties. Recorded for reproducibility only.

## Overall verdict

**Partially functional.**

A stockpile is a priced, mass-balanced facility (`capacityKg x 0.4c`), filled nightly from the herd pool, fined 8,000c on overflow, and drained through haul/compost/apply; field spreading from stored manure runs the setback and winter gates; and its design capacity feeds the shared AU authority behind MMP and construction review. It is not fully functional because `manage_manure`'s provider schema omits most of the required handler arguments, and ongoing overflow is fined only once per episode.

- **Technical support:** **Partially functional.**
- **Economic viability:** **Not established.** 0.4c/kg is the cheapest capacity, but nutrient value is not monetised and no seed was run.

## Severity counts

**Critical 0 / High 1 / Medium 2 / Low 2** (5 findings).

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

1. **MNP-STK-01 (High)** - `manage_manure` provider schema drops `kind`, `capacityKg`, `kg`, `distanceKm`, `feedstockKg` and `fieldId` through description-based narrowing.
2. **MNP-STK-02 (Medium)** - overflow fined once per facility episode (mark clears below 90% fill), so a full stockpile is unpriced after the first 8,000c fine.
3. **MNP-STK-03 (Medium)** - turn labour reported as zero, deferred to cure, and the same hours charged as owner-hour capacity.
4. **MNP-STK-04 (Low)** - clamped overflow mass carries only the flat fine: no liability, no violation, no enabling tool on the notice.
5. **MNP-STK-05 (Low)** - the prompt premise that three tables all load `stockpile` is stale; the authorities are separate.

## Files

- `README.md`
- `stage-01-identity-and-registration.md` ... `stage-09-profit-invariants-repeatability.md`
- `findings-and-fixes.md`
- `verification.md`
