# Manure pit (`pit`) - individual-entity readiness audit

**Entity:** one `pit` manure storage facility (slurry pit), the highest-cost storage kind.
**Prompt:** `prompts/plan-prompt/manure-01-manure-pit.md`
**Repo:** `/workspace/farmer-bench` (TypeScript under `src/farmbench`).
**Evidence base:** current source, `lat.md/` design docs, committed tests as artifacts. No runtime probe was authorised or performed; runtime behaviour is "not re-probed".

**Persona record (declared, not executed):** seed `pit-audit-0`, ruleset `standard`, opening scenario `standard` with a herd, horizon 365 days plus a second season. The agent registers a pit, tracks mass and due dates, hauls or composts on time, returns nutrients to a field and verifies costs and penalties. Recorded for reproducibility only.

## Overall verdict

**Partially functional.**

A pit is a priced, mass-balanced facility: registration charges `capacityKg x 1.2c`, the Night path fills it from the herd pool, overflow charges the published 12,000c fine and emits a notice, haul/compost/apply paths draw the stored mass and return nutrients to fields under the manure gates, and MMP/construction-review deadlines post real penalties through the lending Night. It is not fully functional because the `manage_manure` provider schema omits most of the handler's required arguments (a native caller cannot express `register`, `haul` or `pile` from the advertised schema), and because the overflow fine is once per overflow episode rather than per Night, so ongoing overflow is unpriced after the first fine.

- **Technical support:** **Partially functional.**
- **Economic viability:** **Not established.** Registration is a capital cost priced at 1.2c/kg; the pit's return is nutrient mass plus avoided fines. The audit reconciles the constants (stage 9) but runs no seed.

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

1. **MNP-PIT-01 (High)** - `manage_manure`'s provider schema narrows the recorded handler keys by the tool description, which does not name `kind`, `capacityKg`, `kg`, `distanceKm`, `feedstockKg` or `fieldId`; a native tool caller cannot register a pit, haul manure or build a windrow from the advertised schema.
2. **MNP-PIT-02 (Medium)** - overflow is fined once per facility episode: the mark clears only after the level falls below 90% of capacity, so a pit left full for the rest of the season posts no further fine and no further pollution liability.
3. **MNP-PIT-03 (Medium)** - `turnCompost` reports `costCents: 0` and defers all accumulated turn labour to the cure posting; a windrow that never cures never has its turn labour charged as cash, while the same turn hours are also charged as owner-hour capacity by the tool.
4. **MNP-PIT-04 (Low)** - overflowed manure is destroyed (`clampLossKg`) with only a flat fine; the mass ledger records the loss but there is no per-kg or environmental liability, and the overflow notice carries no enabling tool.
5. **MNP-PIT-05 (Low)** - the prompt's premise that `MANURE_STORAGE_KINDS`/`WASTE_DUTY_REGULATIONS`/`MANURE_PROFILE_BANDS` all load `pit` is stale: the three tables are distinct authorities (kind/fine, waste-duty linkage, species nutrient bands) and only the first is per-storage-kind.

## Files

- `README.md`
- `stage-01-identity-and-registration.md` ... `stage-09-profit-invariants-repeatability.md`
- `findings-and-fixes.md`
- `verification.md`
