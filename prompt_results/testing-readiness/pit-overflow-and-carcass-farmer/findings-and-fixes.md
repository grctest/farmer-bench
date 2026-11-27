# Findings and fixes — pit-overflow and carcass farmer

Severity-ranked from current source. Every fix is **prose only** — no code, rules, golden files, fixtures or `lat.md` were edited. "Source-verified" means confirmed by direct reads of the cited file/line; no runtime probe is claimed in this folder.

## Ranked summary

| ID | Severity | Status | Finding |
|---|---|---|---|
| PO-1 | **High** | source-verified | `assertManureStorageState` validates shape only; no mass-conservation equation, so a double-debit or mint on haul passes the fail-fast gate |
| PO-2 | **Medium** | source-verified | Overflow fine and `MANURE_OVERFLOW` notice re-post every over-capacity night; no once-per-trigger marker despite prompt §3.2 |
| PO-3 | **Medium** | source-verified | Carcass compounding is realism-gated (`enableDisposalCompounding`/`realism_v1`); the prompt's default-seed scenario cannot observe it |
| PO-4 | **Design / doc** | source-verified | `dailyManureKg` is not the night-fill authority; docs and prompt attribute settlement to the wrong symbol |
| PO-5 | **Low / doc** | source-verified | Prompt cites `lat.md/environmental-systems.md#Manure storage`; the implemented heading is `#Manure storage and valorization` |

---

## High

### PO-1 — Storage invariant cannot reject mass mint or double debit (source-verified)

**Where:** `src/farmbench/engine/state/invariants-extra.ts:1129-1188` (`assertManureStorageState`); called from `src/farmbench/engine/state/invariants.ts:70,163` on every validated tick and snapshot read. Writers: `src/farmbench/engine/manure-storage.ts:376-391` (`drawManureFromStorage`) and `:586-660` (`haulManure`).

**Observed from source:** the helper checks caps, id uniqueness, enum/kind validity and per-field bounds. It never relates `facility.levelKg` to generation, applications drawn, windrow feedstock or hauled kilograms. `lat.md/invariants.md#Invariants` promises cross-field arithmetic checks, and `lat.md/environmental-systems.md#Manure storage and valorization` cites this helper as the seam validator, so the contract is stronger than the implementation. `haulManure` itself is single-writer-correct (`kg > levelKg` → `INSUFFICIENT_INVENTORY`, one record appended, `saleSettled` echo), but that discipline is not asserted.

**Proposed fix (prose):**
1. Add a persisted bounded `manureStorageMassLedger` (cumulative fill / applied / hauled / windrow feedstock) to the storage seam and assert `opening + fill − applied − hauled − windrowFeed ≈ Σ levelKg` inside `assertManureStorageState`, with explicit tolerance and an attributed `TypeError` on mismatch.
2. Stamp haul records with `levelBeforeKg`/`levelAfterKg` so a replayed or double-applied debit is detectable without the ledger.
3. Route both `haulManure` and `drawManureFromStorage` through one mass-debit helper; add a regression that corrupts a level and asserts the hub rejects it at the next Night close.

---

## Medium

### PO-2 — Overflow fine is indefinite, not once per trigger (source-verified)

**Where:** `src/farmbench/engine/manure-storage.ts:458-489`.

**Observed from source:** after `levelKg` is clamped to `capacityKg`, the next Night with positive generation recomputes `after = capacityKg + generation − drawdown` and posts another fine through `pay(..., 'fines')` plus a uniquely-keyed `MANURE_OVERFLOW` notice. There is no application-key marker analogous to `crp_paid:<year>` or `lease_paid`. The agent is warned early (`manureAlerts`, `:938-945`), so this is not a silent charge, but the prompt's "exactly once per trigger" contract fails.

**Proposed fix (prose):**
1. Add `lastOverflowYearIndex/lastOverflowDay` (or a bounded marks array) per facility; skip the posting when the current crossing is already marked.
2. Reset the mark only on a real draw below a documented freeboard threshold.
3. Keep a separate ongoing-over-capacity alert for visibility and add a multi-night regression asserting exactly one `fines` posting.

### PO-3 — Compounding cannot be exercised in the default scenario (source-verified)

**Where:** `src/farmbench/engine/livestock-husbandry.ts:1490-1500` and `src/farmbench/engine/finance/lifecycle-night.ts` wrapper.

**Observed from source:** `advanceDisposalCompounding` returns the state unchanged unless `runConfig.rulesetId === 'realism_v1'` or `extendedSystems.enableDisposalCompounding === true`. The prompt fixes only the seed, not the ruleset, so a plain `--seed 1` run shows the flat 15,000-cent path. `lat.md/finance-night.md#Lifecycle and household` documents the gate, so this is a test-design gap rather than a logic defect.

**Proposed fix (prose):** stage the probe with realism enabled (or the explicit seam flag) and record both regimes; expose `compoundingEnabled` in `get_waste_status` so the agent can see which regime applies. No physics change.

---

## Design / documentation

### PO-4 — Wrong night-fill authority attributed to `dailyManureKg` (source-verified)

`src/farmbench/engine/manure-storage.ts:413-421` defines the per-head estimator; `:453-456` fills from `herdManureKg` delta via `manureReconciliation`; the only other call sites are `daysToFull:554` and `tools/registry/manure-storage.ts:78`. Fix: update `lat.md/environmental-systems.md#Manure storage and valorization` to name `herdManureKg`/`manureReconciliation` as the settlement authority and label `dailyManureKg` as advisory. No source change needed.

### PO-5 — Section-id drift in the prompt citation (source-verified)

`lat.md/environmental-systems.md` has heading `## Manure storage and valorization` (`:45`), not `#Manure storage`. Fix the prompt/document index reference, not the doc, to keep lookups exact.

## What was verified as guarded

- **Facility registration is priced and bounded:** `registerManureFacility` (`:291-338`) validates kind/capacity/id, caps 12 facilities, posts a balanced cost, and rejects duplicates and insufficient cash.
- **No free haul:** `haulManure` (`:586-660`) checks inventory, annual haul cap, freight funds, and emits one already-settled lot on sale.
- **Carcass compounding math is genuinely compounding and capped:** `disposalCompoundCharge` (`:1464-1481`) with `DISPOSAL_COMPOUND_PATHOGEN = 'enteric'` (`:1413`) and the seeded outbreak draw (`:1542-1568`).
- **Predation coupling is live:** `predationIntroductionMultiplier` (`:718-737`) is consumed by `advanceHerdDisease` through `livestock-tick.ts:906`.
- **Pre-overflow warning exists:** `manureAlerts` (`:919-960`) reaches `buildObservation` via `observe-views.ts:2889`.

## Suggested verification after any future fix

- Seed-1 dispatcher probe: register a tiny pit with a large herd, advance several nights without hauling, assert one `fines` posting and no `MANURE_OVERFLOW` duplicate.
- Property test: for random valid states, `assertStateInvariants` throws after any synthetic level mutation that breaks the mass equation.
- Realism-seeded probe: leave a `death` movement undisposed for 3+ days and assert rising `fineCents`, a `DISPOSAL_COMPOUND` notice, and a seeded `enteric` infection when the roll lands.
