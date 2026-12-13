# Stage 7 - Tools and caller marks

Are `specialtyMarketToolEntries` exposed and routed, and are forged caller identity marks
rebuilt from state rather than trusted?

- Probe command (intended): `bun run farmbench smoke --seed 1`, call
  `settle_specialty_contract` with forged `variety`, `grade`, `passedSpec`,
  `priceCentsPerUnit`, `discountCents`, `cleanoutHoursLogged`, `offTypePct` and
  `isolationDistanceM` and inspect `ignoredArgs`.
- Fixed seed: `--seed 1`.
- Observed ledger delta: **not re-probed** (source-only).

## Source symbols inspected

- `src/farmbench/tools/registry.ts:82` (import) and `:171` (spread into the registry
  list) - all six specialty tools are routed.
- `markets-specialty.ts:368-1653` tool entries: `sign_specialty_contract` (31.5),
  `file_specialty_document` (31.6), `sample_lot` (31.7), `record_isolation` (31.8),
  `get_specialty_terms` (32), `settle_specialty_contract` (33).
- Caller-mark handling: price :1328-1330; malting flag :1331-1338; discount
  :1341-1351; identity marks :1369-1383; grade :1262-1271.
- `input-schema-fallbacks.ts` entries for the extra args (:1150, :1664 and the
  markets-specialty evidence rows at :529, :559).

## Verdict: works

- All six tools are exposed through the single registry entry list and carry
  `domain: 'markets'`, a phase and an `invoke`.
- Caller price marks are never used: the price comes from
  `settledLotPriceCents` (:1275-1327) with the engine market quote
  (`marketPrice`, :1251-1253). A positive caller price is echoed as ignored
  (:1328-1330).
- Caller grade/variety/passedSpec/cleanout/offType/isolation marks are echoed as ignored
  (:1369-1383); the grade is the persisted lot grade (:1262-1271).
- A caller discount on the florist programme is forced to 0 (:1341-1349).

Residual issue: `contractKind` remains a programme-selection authority when the lot or
field carries any persisted identity (see stage 8). That is a programme-label trust
problem, not a price mark problem; it is filed as F62-01.

Findings: none at this stage beyond F62-01 (stage 8).
