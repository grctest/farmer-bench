# Compost windrow (`compost windrow`) - individual-entity readiness audit

**Entity:** one compost windrow (the `compost` valorization path).
**Prompt:** `prompts/plan-prompt/manure-04-compost-windrow.md`
**Repo:** `/workspace/farmer-bench` (TypeScript under `src/farmbench`).
**Evidence base:** current source, `lat.md/` design docs, committed tests as artifacts. No runtime probe was authorised or performed; runtime behaviour is "not re-probed".

**Persona record (declared, not executed):** seed `compost-audit-0`, ruleset `standard`, opening scenario `standard` with a herd and a registered storage facility, horizon 365 days plus a second season. The agent draws feedstock into a windrow, turns it three times, waits 60 days for the cure, applies the finished compost to a field and verifies labour, cost and gates. Recorded for reproducibility only.

## Overall verdict

**Partially functional.**

The windrow is real bounded state: feedstock is drawn from stored manure, finished and lost mass are documented at 55%, turning is rate-limited, curing is a seeded Night transition with a labour posting, and application delegates to the shared soil-amendment path plus the manure setback/winter gates. It is not fully functional because `manage_manure`'s provider schema omits the arguments the pile/turn/apply actions require, and turn labour is reported as zero cost, deferred to the cure, and also charged as owner-hour capacity.

- **Technical support:** **Partially functional.**
- **Economic viability:** **Not established.** Amendment cost is charged at application and labour at cure; nutrient value is not monetised and no seed was run.

## Severity counts

**Critical 0 / High 1 / Medium 1 / Low 3** (5 findings).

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

1. **MNP-CMP-01 (High)** - `manage_manure`'s provider schema drops `facilityId`-adjacent required keys (`feedstockKg`, `windrowId` is kept, `fieldId` is not, `kg`/`distanceKm` for haul); a native caller cannot build the pile or apply it to a field from the advertised schema.
2. **MNP-CMP-02 (Medium)** - turn labour reports zero cost, is deferred to the cure posting, and the same hours are charged as owner-hour capacity.
3. **MNP-CMP-03 (Low)** - the overflow liability/pricing gap on the feedstock storage applies to the windrow's source facility (shared with the storage-kind audits).
4. **MNP-CMP-04 (Low)** - the cure labour cash posting has no cash check, so a low-cash farm is pushed into overdraft by an automatic Night charge it did not request.
5. **MNP-CMP-05 (Low)** - the prompt premise that `MANURE_STORAGE_KINDS` loads `compost windrow` is stale: windrows are a separate bounded collection (`MAX_COMPOST_WINDROWS = 12`), not a storage kind (M-06).

## Files

- `README.md`
- `stage-01-identity-and-registration.md` ... `stage-09-profit-invariants-repeatability.md`
- `findings-and-fixes.md`
- `verification.md`
