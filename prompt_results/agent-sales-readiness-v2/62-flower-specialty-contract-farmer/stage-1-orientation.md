# Stage 1 - Orientation

Can an agent see the florist programme terms, required documents, identity/variety
requirements, delivery slots and settlement status before attempting a delivery?

- Probe command (intended): `bun run farmbench smoke --seed 1`, then `get_specialty_terms
  {programmeId: "florist_recurring"}`, `get_observation`, `get_upcoming_obligations`.
- Fixed seed: `--seed 1`.
- Observed ledger delta: **not re-probed** (source-only batch rules). Read-only tools
  would not move cash anyway; no runtime output is claimed.

## Source symbols inspected

- `src/farmbench/tools/registry/markets-specialty.ts#specialtyMarketToolEntries` - the
  `get_specialty_terms` entry at :765-807 and `specialtyContractDeadlines` at :102-126.
- `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` (:1004-1032) -
  the florist row with `documents`, `deliverySlots`, `recurring`,
  `shortfallPenaltyCentsPerUnit`, `unit`.
- `src/farmbench/engine/observe-alerts.ts#namedDeadlines` (:577-594) - pushes
  `specialty:delivery:<id>` with `settle_specialty_contract` as the enabling tool.
- `src/farmbench/tools/registry/observability.ts` (:1814-1819) - crop guide
  `specialtyProgrammes` filter.

## Verdict: advisory-only

Works:

- `get_specialty_terms` returns the full florist terms row (paperwork, premium,
  obligations, traps, slots, unit, recurring, shortfall rate) from the same table the
  settlement code reads (`specialtyProgrammeTerms` at :1036-1046).
- Signed specialty deliveries appear in the deadline scan with due day/year and the
  enabling tool `settle_specialty_contract` (observe-alerts.ts:577-594).

Broken / missing:

- There is no read surface for a signed contract's status, filed documents, booked slot,
  committed quantity or settled lots. The only specialty tools are sign, file, sample,
  record isolation, terms and settle (`markets-specialty.ts:368-1653`), and the only
  observation of the seam is the deadline list. An agent must remember what it filed.
- The crop guide advertises `specialtyProgrammes` by `terms.programmeId.includes(crop.id)`
  (observability.ts:1814-1819); `florist_recurring` does not contain `cut_flowers`, so the
  flower crop page shows no florist programme even though `allowedCropIds` accepts it.

Fix:

- Add a `get_specialty_contract` read (or an observation slice) that returns per-contract
  status, filed/missing documents, slot, due day, committed quantity and settledLotIds.
- Match the crop guide by `allowedCropIds` instead of substring on `programmeId`.

Findings: F62-10, F62-11.
