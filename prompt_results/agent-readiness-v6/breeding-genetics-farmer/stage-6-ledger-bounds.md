# Stage 6 — Ledger bounds

`get_genetics cursor=... limit=...`; genetics record cap, archival order, stable
animal/parent IDs, offspring creation at birth, duplicate-record prevention, and
continued recording on large herds.

## Verdict

**Partially functional** (source-verified; not runtime-probed).

- Bounds hold: `GENETICS_LEDGER_CAP = 400`, `appendGeneticsRecord` dedupes by id
  and prunes dead/sold/culled records before oldest; `assertGenetics` validates
  the ≤400 bound and unique ids (`MAX_ADVANCED_SYSTEM_ENTRIES = 400`).
- `nextGeneticsRecordSequence` prevents suffix reuse for purchase/cull ids.
- **Defects:** `get_genetics` provider schema rejects `cursor` (F-BG-01);
  newborn ids omit the year (F-BG-07); Night births write no parental EPDs
  (F-BG-02).

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed — paging args | **Fail** | `geneticsTool.inputSchema` (`advanced-systems.ts:2976`) lacks `cursor`; `additionalProperties:false`; `validateToolArgs` rejects `{cursor, limit}` | source-verified |
| Reachable — handler supports paging | Pass (unreachable) | `getGeneticsStatus` slices `ledger.slice(cursor, cursor+limit)`; returns `ledgerTotal`, `ledgerCursor` | source-verified |
| Executed — cap and archival | Pass | `GENETICS_LEDGER_CAP = 400`; `appendGeneticsRecord` replaces duplicate id, prunes `dead|sold|culled` first, then `shift()` | source-verified |
| Executed — duplicate prevention | Pass | id uniqueness enforced in `appendGeneticsRecord` and `assertGenetics` | source-verified |
| Executed — stable IDs / sequence | Pass | `nextGeneticsRecordSequence` scans retained ids for highest suffix; used for purchase and cull records | source-verified |
| Effective — offspring creation at birth | Partial | Night detail birth appends `calveAnimals` rows; IDs `<herd>-NB<day>-<n>` omit `yearIndex` (F-BG-07); parental EPDs omitted (F-BG-02) | source-verified |
| Effective — continued recording on large herds | Partial | `assertAdvancedSystemsState` caps individuals at 5,000; genetics capped at 400; `ensureIndividuals` uses sentinel sample; append still occurs and prunes | source-verified |
| Settled/durable | Pass | ledger persists in `state.genetics.records`; invariants enforce | source-verified |

## Complete trace

| Element | Detail |
|---|---|
| Public tool | `get_genetics` `cursor`/`limit` |
| Exact schema | `geneticsTool` — no `cursor`; `limit:number` |
| Handler | `getGeneticsStatus` (`registry-livestock-depth.ts:927`) |
| Engine | `livestock-cohorts.ts#appendGeneticsRecord`, `#GENETICS_LEDGER_CAP`, `#nextGeneticsRecordSequence`, `#calveAnimals`, `#writeHerdCalvingGenetics` |
| Night caller | `livestock-tick.ts#advanceHerdDetail` → `calveAnimals` → `appendGeneticsRecord` |
| Persisted state | `state.genetics.records` |
| Invariants | `invariants-advanced-systems.ts#assertGenetics`; per-herd `individuals` unique-id check |
| Observation | `get_genetics` ledger page; `get_herd_status detail=individual` |
| Ledger/NAV | none (genetics ledger is non-monetary) |
| Source symbols | `getGeneticsStatus`, `appendGeneticsRecord`, `GENETICS_LEDGER_CAP`, `nextGeneticsRecordSequence`, `calveAnimals`, `ensureIndividuals`, `expressEpd`, `assertGenetics` |

## Notes and gaps

- The handler's paging is dead code from the provider's point of view because
  the closed schema does not admit `cursor` (F-BG-01).
- Newborn ids: `calveAnimals` builds `${herdId}-NB${day}-${damIndex+1}`; two
  calves born on the same day of different years collide. `appendGeneticsRecord`
  would overwrite the row, and the animal table would contain duplicate ids that
  `assertAdvancedSystemsState` rejects. Within a single 365-day year this is
  masked; across the "repeatable" requirement it is a real defect (F-BG-07).
- Offspring `damId` is the *animal* id in detail mode, but the dam's ledger
  record id is a purchase id (`H-1-P...`), so `resolveCalvingGenetics` cannot
  find the dam record — further reducing pedigree/EPD fidelity (part of
  F-BG-02).
- No runtime probe was run; see [verification.md](verification.md).
