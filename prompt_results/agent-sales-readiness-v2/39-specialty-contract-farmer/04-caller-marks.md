# Stage 4 - Caller marks

Does `deriveIdentityRecord` rebuild identity from state, ignoring
caller-supplied flags?

## What works

- `deriveIdentityRecord` (`src/farmbench/tools/registry/markets-specialty.ts:258-364`)
  takes only `(state, lot, programmeId)`; every field comes from persisted state:
  seed chain (`seedChainForLot`, `:216-256`), field/lot `specialtyIdentity`,
  sprayer hygiene records, storage bin prep and the seed lot purity.
- Caller identity flags are explicitly echoed as ignored at settlement: the
  loop over `passedSpec`, `ipPremiumCentsPerBu`, `cleanoutHoursLogged`,
  `cleanoutHoursRequired`, `offTypePct`, `isolationDistanceM`, `grade`,
  `variety`, `varietyApproved` (`markets-specialty.ts:1369-1383`).
- Caller price marks are ignored: `priceCentsPerUnit` (`:1261`, `:1328-1330`),
  `feedPriceCentsPerBu`/`maltingPriceCentsPerBu` (`:1524-1537`), and the
  malting `proteinPct`/`moisturePct`/`germinationPct` fields (`:1438-1442`).
  Settlement price is `settledLotPriceCents` from engine market state
  (`:1275-1308`).
- A caller `contractKind` label cannot select the malting branch: it is
  selected only by a persisted signed contract (`:1423-1431`).
- A caller `malting` flag is echoed, never authority (`:1331-1338`).
- A caller programme label alone cannot open settlement: with no contract and
  no persisted identity the tool returns `SPECIALTY_PROGRAMME_REQUIRED`
  (`:1059-1078`).

## What is broken or missing

- **`record_isolation` is a caller-mark writer.** The tool stores the caller's
  `distanceM` as if it were measured evidence (`:704-759`); the later sale then
  "rebuilds from state" - but the state was written by the caller. The lens
  "caller marks must be ignored" is only satisfied one hop later.
- **`file_specialty_document` accepts a bare document id.** The caller chooses
  which document to claim; nothing verifies a certificate, moisture read or
  oil spec exists (`:566-618`).
- **Persisted variety can default approved.** `varietyApproved` falls back to
  `true` (`:327`), so a persisted variety without a stamp is treated as
  approved unless something explicitly writes `false`.

## How to fix

1. Make `record_isolation` derive the distance from field/neighbour geometry,
   or require a `sampleId`/evidence reference it can validate.
2. Give `file_specialty_document` a typed evidence argument and verify it
   against a state-derived record before appending the document.
3. Default `varietyApproved` to false unless a state writer stamps it.
