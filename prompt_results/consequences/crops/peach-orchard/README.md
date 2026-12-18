# Consequence audit — peach orchard block (`peach`)

Scope: one `peach` perennial block (`PERENNIAL_PROFILES.peach`, an engine block id and **not** a
catalog `CROP_IDS` entry), its NAV structure `PERENNIAL-<fieldId>`, annual care work
(`prune_perennial_block`, `thin_perennial_fruit`), harvest (`harvest_perennial_block`) and the
`FRUIT-<fieldId>-<year>` lot. Parcels, labour, bins and buyers are coupling paths only.

Target folder: `prompt_results/consequences/crops/peach-orchard/` (repository convention; the
standalone prompt numbers it `20-peach-orchard`).

## Run identity

| Item | Value |
|---|---|
| Seed | `1` (repeat `2`, `3` for any future probe) |
| Ruleset | `standard` (audit-contract label; current source pins the sole ruleset `realism_v1` in `resolveRunConfig`) |
| Opening scenario | canonical `standard` opening (`CANONICAL_OPENING_ID`): one 40-acre leased field `F-001`, 10,000,000¢ cash, 5,000,000¢ operating line |
| Observability / livestock detail | `full` / `herd` (audit defaults; source defaults `individual`) |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730 days for multi-year/bearing/removal claims |
| Realism variant | `realism_v1` where weather seams matter |
| Runtime probing | **Not re-probed** — no tests, lint, typecheck, `lat check`, full checks, probe or live provider was run; no probe was authorized. |

## Evidence classes

- **source-verified** — read directly from current `src/farmbench/**` (all findings below).
- **committed-artifact** — read from committed `lat.md/**`, `README.md`, `CHANGELOG.md`.
- **runtime-probed** — **none** in this audit.
- **historical** — prior `prompt_results/consequences/crops/peach-orchard/` reports, used only as leads.

## Overall verdict

**Partially functional.**

### Technical support

The peach block is a real, registered, persisted entity with paid care, a NAV-bearing structure,
harvest, sale, refusal, disposal and removal paths that all post through the shared ledger. The
mechanics that exist are internally consistent and deterministic. Material gaps:

- no frost-harvest gate is wired to `harvest_perennial_block` (`frostHarvestGateForField` has no caller);
- `recordBlockDiseasePressure` has no live writer, so disease carry-over cannot start;
- a refused-grade fruit lot is still carried at book value in NAV although no outlet can buy it;
- non-cash outlets and disposal do not consume the lien guard that `sell_perennial_fruit` applies;
- `recordBlockSkippedYear` has no caller, so a skipped harvest leaves no marker unless a later harvest backfills it;
- advisory yield records can evict real harvest history from the 4-entry `yieldHistory`;
- the sole bearing day of a 730-day run is not disclosed by the harvest alert or the block's `nextTool`.

### Economic result

- On the canonical opening a 40-acre peach block costs **60,000,000¢** (40 × 1,500,000¢) while cash is
  **10,000,000¢** plus a 5,000,000¢ operating line: `establish_perennial_block` returns
  `INSUFFICIENT_FUNDS`, so no peach block exists in the default run.
- Bearing opens only at `yearIndex 2` (age 3). A 365-day run ends at `yearIndex 1`, so no peach
  harvest exists in the scored year. A 730-day run reaches `yearIndex 2` only on its final absolute
  day, so at most one harvest-and-sale is possible at the horizon edge.
- Even at bearing age, the disclosed realizable value is 30,000,000¢ against a 60,000,000¢
  establishment cost, so `get_perennial_status` always reports `paybackBeyondHorizon` for peach.
- Conclusion: **not viable in the 365-day scored horizon**, and marginal at the 730-day edge.
  Economic questions are separate from the technical support above.

## Per-entity coverage matrix

Verdict key: **Y** implemented and reachable; **P** partial; **G** gap; **U** unreachable in the
audited horizon; **N/A** not applicable. Every row carries all eight required verdicts.

| Entity / row | Immediate damage | Delayed degradation | Propagation | Persistence | Observation | Paid recovery | Valuation / refusal | Settlement |
|---|---|---|---|---|---|---|---|---|
| Profile `peach` (`PERENNIAL_PROFILES.peach`) | N/A — constants only | P — care windows, bearing age and biennial strength exist; `chillHours` has no consumer | N/A | Y — profile is `as const` code | P — `get_perennial_profiles` publishes it; no chill readout | N/A | P — yield/price published; no catalog quote because absent from `CROP_IDS` | N/A |
| Block `PERENNIAL-<fieldId>` | Y — establishment posts ledger and appends structure | P — age term and monthly 0.5-point structure wear | Y — structure sits in the NAV `structures` bucket and owner-hour pool | Y — block and structure survive tick/phase/year | Y — `get_perennial_status`, `get_field_status`, payback alert | Y — `remove_perennial_block` at resale basis | P — structure valued at resale; fruit has no catalog quote | Y — one balanced posting per action |
| Care work `peach` | Y — prune/thin stamps + ledger cost | P — missed prune ×0.85, overload penalty; no natural load growth | Y — shared 12 h owner-hour pool | Y — season/year stamps persist | Y — `perennial:prune`/`perennial:thin` alerts | P — prune/thin once per season/year; no in-year overload recovery | N/A | Y — cost posts once under the stamp guards |
| Harvest `peach` | U in 365; P at the 730-day edge — lot + yield record | P — biennial 0.12, frost and disease terms | Y — inventory NAV, lien, owner hours | Y — `yieldHistory` ≤ 4 and field harvest stamp | G — harvest alert requires day > 150 and `nextTool` prefers thin | P — one harvest per year; sample lot only disposable at cost | P — engine grade; sample refused; no cold-chain seam | P — lot is created with value but no ledger posting |
| Fruit lot `FRUIT-<fieldId>-<year>` | Y — inventory lot with grade and value | G — instant sale, no holding or cold-chain decay | P — lien on sale only; donation/disposal bypass it | Y — lot persists until sold or disposed | Y — sale redirect, lot fields | Y — sell or paid disposal | P — `sample` refused; held/residue gate not consumed by the fruit outlet; NAV still carries refused value | Y — sale removes the lot and posts cash once |

## Coverage caveats

- No runtime probe was authorized. Every behavioral claim is source-derived; no dispatcher success is
  asserted.
- The canonical opening cannot fund a peach block, so no peach-specific settlement can occur in the
  default 365-day run. Bearing settlement is analyzed at the 730-day final-day boundary and beyond.
- The prior audit in this folder was treated as historical only; see `findings-and-fixes.md`.
- `lat.md` non-test docs, root `README.md` and `CHANGELOG.md` were read for this audit; the
  implementation map is `tool-catalog.md`, `tool-plumbing.md` and `tools.md`.
