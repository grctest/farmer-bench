# Findings and fixes

## Resolved since prior audit
No prior audit exists for this prompt id (`prompt_results/consequences/cross-system/04-...` was absent
before this run). Nothing to resolve or re-open.

## Critical
None.

## High
None.

## Medium

### F1 (Medium -> Low) — Processor acceptance trusts caller booleans instead of persisted disease/withdrawal truth
- **Where**: `src/farmbench/engine/livestock-processing.ts#processorDeliveryAcceptance` (`:964-999`).
- **Caller chain**: processor delivery handler → `processorDeliveryAcceptance`.
- **Persisted before/after**: the helper reads no herd/state id; `clinicalSick`, `quarantined`, `withdrawalActive` are arguments.
- **Ledger/NAV effect**: a stale argument can accept a quarantined or withdrawing animal, removing head and posting processor cash; NAV falls less than it should.
- **Evidence class**: source-verified.
- **Fix**: take the authoritative `LivestockSaleGateResult` (or `HerdState`) and derive the booleans internally; refuse when the gate result is absent or `allowed=false`.
- **Positive regression**: herd with active withdrawal → refused, head unchanged, no cash.
- **Negative regression**: clean herd → accepted exactly once, slot ledger increments once.
- **Correction (Medium -> Low)**: both call sites run the authoritative `livestockSaleGate` first and return on `!allowed` (`tools/registry/markets.ts:1419` before `:1636`; `tools/livestock/registry-livestock-depth.ts:517` before `:654`), and neither passes `clinicalSick`/`quarantined`/`withdrawalActive`, so the helper's disease checks cannot decide a live sale. The defect is a weaker helper contract (defense-in-depth drift), not a processor-cash mint. Re-verified `livestock-processing.ts:964-1024` (source-verified). Same issue as `03 F2`.

### F2 — Control-zone/standstill hop depends on caller distance for unlinked, non-avian herds
- **Where**: `src/farmbench/engine/livestock-sale-gate.ts#persistedZoneDistanceMiles` (`:385-398`), consumed at `:537-580`.
- **Caller chain**: `livestockSaleGate` → `persistedZoneDistanceMiles` → zone checks.
- **Persisted before/after**: no write; distance from `premisesId`/`movements` or caller.
- **Ledger/NAV effect**: an in-zone non-avian animal can be sold despite an active HPAI zone.
- **Evidence class**: source-verified.
- **Fix**: persist premises geolocation; block all species when an active zone exists and distance is unresolved.
- **Positive regression**: unlinked cow herd near an active zone → CONTROL_ZONE_BLOCK.
- **Negative regression**: linked same-premises herd → blocked; distant herd → OK.
- **Re-verified**: `persistedZoneDistanceMiles` (`:385-398`) and blocks (`:541-580`) (source-verified). Same shared-gate fix as `01 F1` / `03 F1`; the caller-distance override is `01 NEW-01`.

## Low

### [INVALIDATED] F3 — Honey hold covers only `honey_extracted`
- **Where**: `src/farmbench/engine/food-safety.ts#apiarySaleBlocked` (`:954-969`) returns `false` for any other product id; `livestock-sale-gate.ts#livestockLotWithdrawalBlock` (`:237-238`) also exempts `honey_extracted`.
- **Detail**: if comb honey, beeswax or other hive products are saleable ids, they bypass the apiary withdrawal/residue hold.
- **Evidence class**: source-verified (scope of the check); full product id list not enumerated in this pass.
- **Fix**: gate every hive-derived product id, or centralise hive-product ids in one set read by both gates.
- **Positive regression**: comb honey during withdrawal → refused.
- **Negative regression**: clean extracted honey → saleable.
- **Reason**: `honey_extracted` is the only hive-derived product id in the catalog (`src/farmbench/catalog/data/products/livestock.json:21`; `animals/animals.json:157` lists only `honey_extracted` and `pollination`), and every traced honey outlet consults `apiarySaleBlocked` (`registry-livestock-sales.ts:464`, `apiary.ts:34`, `registry-apiary-harvest.ts:40`, `community.ts:399`). There is no other saleable hive product to bypass the hold, so this is not a current defect; keep it as a hardening note if new hive products are catalogued.

### F4 (Low, corrected) — Herd disease countdown has no year stamp of its own
- **Where**: `src/farmbench/engine/state/herd-care-state.ts#HerdDiseaseState` (`:77-88`).
- **Detail**: `daysRemaining` is relative; year-boundary survival relies on the Night decrement and on the paired `HealthEpisodeState.startedYearIndex`. Not proven to survive a rollover without double-decrement or silent clear.
- **Evidence class**: source-verified (shape); boundary behaviour unverified.
- **Fix**: pair the countdown with an absolute `untilYearIndex`/`untilDay` (or assert the episode link) and add an invariant.
- **Positive regression**: disease carried across day 365 keeps `daysRemaining` monotone and quarantine active.
- **Negative regression**: cured herd → quarantine cleared.
- **Correction**: `daysRemaining` is decremented exactly once per disease pass (`livestock-disease.ts:212`) and the disease is cleared only at `<= 0` (`:256-258`); nothing resets it on day-365 rollover, so the "double-decrement or silent clear" concern is not supported by source. The residual gap is auditability only (no absolute until stamp), which keeps severity at Low. `HerdDiseaseState` shape re-verified at `herd-care-state.ts:77-88` (source-verified).

### F5 — Implementation-map documents named by the contract are absent
- **Where**: `lat.md/agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `navigation.md`.
- **Evidence class**: committed-artifact.
- **Fix**: restore them or update the contract's map.
- **Positive regression**: `lat check` resolves links.
- **Negative regression**: n/a.
- **Re-verified**: all four files are absent from `lat.md/` (directory listing plus per-file glob); `tool-catalog.md`, `tool-plumbing.md` and `tools.md` exist.

## New findings (enhancement pass)

### NEW-01 (Medium) — Partial-cash evasion fine is permanently forgiven and marked paid
- **Where**: `src/farmbench/engine/livestock-sale-gate.ts#postEvasionFine` (`:327-383`), cash cap at `:344-347`, evasion marker at `:368-378`.
- **Caller chain**: `livestockSaleGate` (`:678`) and `tools/livestock/registry-livestock-followups.ts:272` → `postEvasionFine`.
- **Persisted before/after**: the fine is `min(UNREPORTED_MOVEMENT_EVASION_FINE_CENTS = 25_000, cash)` (`:88,344-347`); after posting, `extendedSystems.livestockEvasionFines[movementId] = true` (`:368-378`) records the evasion as settled, so the unpaid remainder can never be charged again.
- **Ledger/NAV effect**: an agent that keeps cash low pays a fraction of the $250 biosecurity fine and the debt is closed permanently; the ledger understates the penalty.
- **Evidence class**: source-verified.
- **Fix**: post the unpaid remainder to `accounts_payable` (as `finance/insurance-night.ts:223` and `lease-engine.ts:1524-1560` already do), or defer the marker until the full fine is settled.
- **Positive regression**: cash 1_000 with a 25_000 evasion fine → cash 0, payable 24_000, marker set once.
- **Negative regression**: cash >= 25_000 → cash debited 25_000, payable 0, retry posts nothing.

## Enhancement pass summary
- F1 Corrected (Medium -> Low) — sale gate precedes both call sites; shared with `03 F2`.
- F2 Confirmed (source-verified) — shared with `01 F1` / `03 F1`.
- F3 Invalidated — `honey_extracted` is the only hive product id; all traced outlets use the apiary gate.
- F4 Corrected (year-boundary risk unsupported; auditability note remains; Low).
- F5 Confirmed (all four implementation-map docs absent).
- NEW-01 added (Medium).
- Counts: 2 confirmed / 2 corrected / 1 invalidated / 1 new.
