# Findings and fixes — catalog-provenance-register farmer

Severity-ranked. Every finding cites either a live-caller chain (file:symbol) or a fixed-seed `--seed 1` probe result that was actually executed. Findings are about the implemented state, not hypotheticals.

---

## F1 — Critical: no register assertion is ever called; untagged constants reach a run

**Finding.** The documented guarantee "assertSourceRegister rejects unsourced constants" and "assertProvisionalCoverage enforces coverage" is not implemented as a gate. The helpers exist, are correct in isolation, and pass on shipped data — but nothing in `src/`, `scripts/` or `tests/` calls them. Publication evidence has no register field, so no publish/no-publish decision can consider provenance tags.

**Evidence (live caller trace).** Exhaustive grep found definitions only, zero callers:
- `src/farmbench/catalog/source-register.ts:1449 assertSourceRegister` — 0 callers
- `src/farmbench/catalog/source-register.ts:1469 aggregateCoverage` — 0 callers
- `src/farmbench/catalog/source-register.ts:1486 summarizeProvenance` — 0 callers
- `src/farmbench/catalog/source-register.ts:1321 REQUIRED_SOURCE_CONSTANT_IDS` — 0 callers
- `src/farmbench/catalog/provisional.ts:873 assertProvisionalRegister` — 0 callers
- `src/farmbench/catalog/provisional.ts:889 untaggedProvisional` — 0 callers
- `src/farmbench/catalog/provisional.ts:899 assertProvisionalCoverage` — 0 callers
- `src/farmbench/catalog/provisional.ts:52 PROVISIONAL_REGISTER` — 0 callers (outside its own module)

The *only* live consultation of `SOURCE_REGISTER` is narrow: `src/farmbench/validity/calibration.ts:1136` (`assertCalibrationBand` → `findSource`) and `:1530` (`bandSource`), reached from `evaluateCalibrationBand` at `:1181`. That checks calibration-band `sourceId` strings, not constant usage at load or publication.

**Evidence (probe).** `--seed 1` untagged price injection: `buildCatalogBundle` accepted `base_price.amount_cents: 12 → 99999` plus `provenance.source='UNREGISTERED-UNTAGGED-PRICE'` with `buildError: null`; `createRun({seed:'1', catalog: injected})` → `createSession` → `invokeTool` advanced 4 phases. `ValidityEvidence` at `src/farmbench/validity/gates.ts:148-162` has V1–V9 fields and no register/tag field; `evaluateValidityGates` (`:182`) contains no register reference.

**Fix.**
1. In `src/farmbench/catalog/loader.ts:286 buildCatalogBundle`, before returning, call `assertSourceRegister(SOURCE_REGISTER)`, `assertProvisionalRegister(PROVISIONAL_REGISTER)`, `assertProvisionalCoverage(PROVISIONAL_REGISTER, lowConfidenceIds)`, and fail closed on `aggregateCoverage(SOURCE_REGISTER, REQUIRED_SOURCE_CONSTANT_IDS).missing.length > 0`.
2. Add a `registerEvidence` field to `ValidityEvidence` (`validity/gates.ts:148`) and require it in `evaluateValidityGates` (`:182`); a missing/failed register digest fails V4/V8 rather than publishing.
3. Add regression tests that inject an untagged constant and assert a rejection from `loadCatalogBundle` and from the release report.

---

## F2 — High: bundle hash does not bind the register tags or code constants to a run

**Finding.** `lat.md/provenance-integrity.md#Canonical hashing` and `lat.md/catalog.md#Catalog bundle` say the bundle hash pins the exact tagged data a run starts from. In code the hash covers only the 31 catalog data domains; the two register arrays and code-level price/realism constants are not inputs, so editing a provenance tag or an untagged code price leaves the run identity unchanged.

**Evidence (source).** `src/farmbench/catalog/loader.ts:337-371 hashCatalogBundle` builds `canonicalHash({calendar, crops, products, …, chains})`; call site `:332` inside `:286 buildCatalogBundle`. `CatalogBundle` (loader.ts `:68-125`) has no `sourceRegister`/`provisionalRegister` field. Inline `provenance` objects on catalog rows are hashed as data but never validated against either register.

**Evidence (probe).** Clean hash `22b2ffe4c777756b86348f4045a6e412b800cbe86c6566600582fe1c30c9c7cb`; after injecting the untagged price the hash became `f83363cb979503480271f51abff18e7362899906f625bbc35a84f1c2714a75cb`. The change came from the edited catalog value, **not** from any tag check — no assertion ran, and a run built from the injected bundle was accepted.

**Fix.**
1. Extend `CatalogBundle` with `registerDigest: string` computed by `canonicalHash` over sorted `SOURCE_REGISTER` + `PROVISIONAL_REGISTER` rows (including `source`, `citation`, `url`, `retrievedAtIso`, `confidence`, `tolerancePct`, `owner`, `issue`). Add it to `hashCatalogBundle`'s object at `loader.ts:337`.
2. Enumerate the IDs of code-level tagged constants used by a run and bind that ID set into `RunProvenance` (`runner/results.ts#buildResultProvenance`) and the attempt manifest (`season/manifests.ts#attemptContentHash`).
3. Verify the digest on `restoreRun` (`facade.ts:196`) alongside the existing catalog-hash check at `:197`.

---

## F3 — High: the agent cannot see register requirements through the public tool surface

**Finding.** An agent playing the season has no way to discover which constants need a source or provisional tag, or whether coverage is complete. `buildObservation` publishes many state views but no provenance/register view, and no tool exposes the registers.

**Evidence (probe).** `TOOL_REGISTRY` names matching `/register|provenance|provisional|source|catalog/` returned only `register_infrastructure_asset` and `register_species_detail` (unrelated). `invokeTool('get_source_register')` → `{ok:false, code:'UNKNOWN_TOOL'}`. Observation top-level keys from `get_observation`: `yearIndex, day, phase, tick, date, cashCents, opportunities, domains, capacity, allowExternalLabor, crewHired, crewHint, fieldCount, workOrderCount, noticeCount, notices, workOrderIds, cashFlow, pendingInputs, finance, fields, herds, reputation, marketReport, contractor, readiness, tax, workOrders, alerts, deadlines, activity, rumours`; regex for register/provisional/provenance/catalogHash/tagged → `false`.

**Evidence (source).** `src/farmbench/engine/observe.ts:667 buildObservation` has no register field; `src/farmbench/tools/input-schema-fallbacks.ts` exposes price keys (`priceCentsPerBu` at `:99`, `priceCents`/`salePriceCentsPerKg` at `:193-194`) but no provenance/tag keys, so native tool callers cannot inspect or pass tag state.

**Fix.**
1. Add a read-only tool `get_catalog_provenance` to `src/farmbench/tools/registry/observe.ts#observeToolEntries` that returns `aggregateCoverage`, `untaggedProvisional`, and `summarizeProvenance` from the two registers.
2. Add a bounded `provenanceGaps` field to `Observation` in `observe.ts:667` so phase-gated agents see gaps alongside other alerts.
3. Add matching keys to `input-schema-fallbacks.ts` only if a mutation tool is introduced; keep the read-only tool schema-free otherwise.

---

## F4 — Medium: `catalog check` prints a hash but never checks the registers

**Finding.** The only catalog CLI command loads the bundle and prints counts plus `catalogHash`; it never calls a register assertion or reports coverage, so an operator running the documented command sees no provenance verdict.

**Evidence (probe/source).** `runCli(['catalog','check'])` returned counts and `catalogHash: 22b2ffe4…` with no coverage/tag fields. `src/farmbench/cli/commands/catalog.ts:3 runCatalogCommand` only calls `loadCatalogBundle()` and writes counts + hash.

**Fix.** In `runCatalogCommand`, call the helpers from F1, add `sourceCoverage`, `provisionalGaps`, `provenanceSummary` to the JSON, and return exit code 1 when any register assertion throws.

---

## F5 — Medium: "source" rows are overwhelmingly unverified self-declarations

**Finding.** Even the advisory register does not meet the docs' "cite sources" contract: every one of the 87 rows is `confidence: 'low'`, and 72 of 87 have neither a URL nor a retrieval date. A gate built on these rows would still accept non-verifiable constants.

**Evidence (probe).** `summarizeProvenance(SOURCE_REGISTER)` → `{total:87, low:87, medium:0, high:0, withUrl:15, withRetrievalDate:15, withTolerance:85, withUnit:87}`.

**Evidence (source).** `src/farmbench/catalog/source-register.ts:40 SOURCE_REGISTER` rows use `source: 'user_supplied_*_framework'` / plan-section citations with `retrievedAtIso: null`, `url: null`, `confidence: 'low'`; `assertSourceRecord` (`:1412`) only checks *format*, never that a URL/date exists.

**Fix.**
1. Strengthen `assertSourceRecord` (`source-register.ts:1412`) to require `url !== null`, `retrievedAtIso !== null`, and `confidence !== 'low'` for any `constantId` in `REQUIRED_SOURCE_CONSTANT_IDS`.
2. Migrate the 72 gap rows to `PROVISIONAL_REGISTER` with an expiry `limitation` and require an explicit, expiring deviation waiver in the publication gate.

---

## F6 — Low: provisional coverage is self-referential and cannot detect a new untagged constant

**Finding.** The coverage check passes because the provisional register mirrors the source register one-for-one (87/87); it is not computed from the constants the run actually consumes. A newly introduced price constant is therefore "covered" by construction and invisible to every helper.

**Evidence (probe).** `SOURCE_ROWS=87`, `LOW_CONFIDENCE_ROWS=87`, `PROVISIONAL_ROWS=87`, `untaggedProvisional(PROVISIONAL_REGISTER, REQUIRED_SOURCE_CONSTANT_IDS)` → `{total:87, tagged:87, untagged:[]}`, `assertProvisionalCoverage(PROVISIONAL_REGISTER, lowIds)` → `PASS` — all called directly in the probe, none called by production.

**Fix.** Replace the low-confidence-id input to `assertProvisionalCoverage` (`provisional.ts:899`) with an enumerated, versioned `RUN_CONSTANT_IDS` set derived from the catalog schemas and code constants actually read during a `--seed 1` run; require every id to appear in exactly one register and be present in the register digest from F2.
