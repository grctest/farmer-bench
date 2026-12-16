# Findings and fixes - honey farmer

Prior-audit notes are historical leads; each item was re-checked against current source.

## HNY-06 - Caller-controlled honey grading and inventory revaluation (High)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/tools/livestock/registry-livestock-bees-storage.ts#manageBeesStorage` (lines 20-70): `moisturePct`, `floralPurityPct`, `tempC`, `humidityPct` and `days` are read from tool input with state only as a default; `apiaryStorageQuality(...)` produces `storedGrade`/`lossPct`, and every `honey_extracted` lot is rewritten with `grade: stored.grade` and `valueCents * gradeMultiplier(stored.grade) / priorMultiplier`.
- **Why:** an agent can pass ideal conditions (e.g. moisture 15, purity 100) to upgrade lots and raise inventory NAV at will, with no cash or work cost. This is a caller-controlled economic input on the scored NAV.
- **Fix:** derive storage conditions from persisted state (structure set-points, weather, elapsed days) and treat the arguments as read-only overrides that are echoed in `ignoredArgs`; re-grade only through the Night `advanceHoneyStorage` path.
- **Positive regression:** a lot stored at 17.5% moisture and 92% purity keeps its derived grade when the caller passes 15/100; `ignoredArgs` lists the discarded keys.
- **Negative regression:** a genuine Night decay in warm, humid storage still lowers the grade and posts no cash.

## HNY-01 - No fixed-seed apiary-only margin (High)

- **Evidence class:** committed-artifact (absence).
- **Where:** `docs/reference/scripted-year-baseline.json` is mixed and unprofitable on seeds 1-3; no apiary-only attempt exists.
- **Fix:** add an apiary-only driver (establish, manage, harvest, sell) with committed paired evidence and a `provisional-interim` band.
- **Positive regression:** 365-day apiary attempt completes with invariants holding.
- **Negative regression:** no-op golden hash unchanged.

## HNY-07 - `deriveSplitReady` has no production caller (Low)

- **Evidence class:** source-verified.
- **Where:** `src/farmbench/engine/bees.ts:346` exports `deriveSplitReady`; a repo-wide grep finds no caller outside its definition, while `apiary-gates.ts#splitGate` is the documented readiness authority.
- **Fix:** delete the duplicate helper or route the status read through it; do not let two split predicates drift.
- **Positive regression:** `manage_bees status` and the split action report the same readiness for one colony.
- **Negative regression:** an unready colony is refused with the gate reason and no state change.

## HNY-08 - Schema/dispatch drift on labour rate and sale aliases (Low)

- **Evidence class:** source-verified (handler reads) + historical lead for schema.
- **Where:** `src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:153-155,1304` reads `labourRateCentsPerHour` and `src/farmbench/engine/apiary-quality.ts:648` consumes it, but the generated schema for `manage_bees` does not advertise it; `src/farmbench/tools/livestock/apiary.ts:29-35` recognizes `sell_honey`/`sell`/`trade` only for the honey-trade block, after which they fall through to `manageBees` and return `VALIDATION_ERROR`.
- **Fix:** either add `labourRateCentsPerHour` to `TOOL_ARG_KEYS_BY_NAME` for `manage_bees` or make the handler ignore it explicitly with `ignoredArgs`; route the sale aliases to `sell_product` or remove them.
- **Positive regression:** a valid labour rate is accepted, or echoed as ignored; `sell_honey` either settles or returns an unknown-action code naming `sell_product`.
- **Negative regression:** unknown action strings still return `VALIDATION_ERROR` without state change.

## Not confirmed / not re-reported

- HNY-02 extraction `mintsLot:false` + Evening gate, HNY-03 grade/standing aliases, HNY-04 chore capacity, HNY-05 `settlementKind` are resolved per the prompt.
- Pollination contract once-keys and `assertApiaryContracts` were verified as described.
