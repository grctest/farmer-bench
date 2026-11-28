# Findings and fixes — pit-overflow and carcass farmer

Severity-ranked from **current** source (re-audit 2026-11-28). Every fix is prose only — no code, rules, golden files, fixtures or `lat.md` were edited. Evidence labels: **source-verified** = direct read of the cited current symbol; **runtime-probed** = provider-free `bun` evaluation of a current export; **committed-artifact** = committed JSON/fixture/manifest (none relied on here).

## Ranked summary

| ID | Severity | Status | Evidence | Finding |
|---|---|---|---|---|
| PO-1 | **High** | open (re-confirmed) | source-verified | `assertManureStorageState` validates shape only; no mass-conservation equation, so a double-debit or mint on haul passes the fail-fast gate |
| PO-2 | **Medium** | open (re-confirmed) | source-verified | Overflow fine and `MANURE_OVERFLOW` notice re-post every over-capacity night; no once-per-trigger marker |
| PO-3 | **Medium** | open (re-confirmed) | source-verified + runtime-probed constant | Carcass compounding is gated (`realism_v1` / `enableDisposalCompounding`); the prompt's default-seed run cannot observe it |
| PO-4 | **Design / doc** | open (re-confirmed) | source-verified | `dailyManureKg` is not the night-fill authority; docs/prompt attribute settlement to the wrong symbol |
| PO-5 | **Low / doc** | open (re-confirmed) | source-verified | Prompt cites `#Manure storage`; the implemented heading is `Manure storage and valorization` (`lat.md/environmental-systems.md:45`) |

**Now-resolved / corrected items:** none. All five prior findings were re-checked against current source and remain present; no fix landed in the audited symbols since the prior audit.

---

## High

### PO-1 — Storage invariant cannot reject mass mint or double debit (source-verified)

**Where:** `src/farmbench/engine/state/invariants-extra.ts:1129-1188`; called from `state/invariants.ts:175`. Writers: `manure-storage.ts:383-397,592-640`.

**Observed:** the helper checks caps, id uniqueness, enum/kind validity and per-field bounds only. It never relates `Σ facility.levelKg` to generation, applications drawn, windrow feedstock or hauled kilograms. `haulManure` is single-writer-correct (`kg > levelKg` → `INSUFFICIENT_INVENTORY`, one record, `saleSettled` echo), but that discipline is not asserted, contrary to `lat.md/invariants.md#Invariants`.

**Fix:** (1) add a persisted bounded `manureStorageMassLedger` and assert `opening + fill − applied − hauled − windrowFeed ≈ Σ levelKg` in `assertManureStorageState` with explicit tolerance; (2) stamp hauls with `levelBeforeKg`/`levelAfterKg`; (3) route both debit writers through one helper and add a corruption regression.

## Medium

### PO-2 — Overflow fine is indefinite, not once per trigger (source-verified)

**Where:** `src/farmbench/engine/manure-storage.ts:464-495`.

**Observed:** after a clamp to capacity, the next positive-generation night recomputes `after = capacityKg + generation − drawdown` and posts another `fines` posting plus a uniquely-keyed `MANURE_OVERFLOW` notice. No application-key marker exists. `manureAlerts` warns early, so this is not a silent charge, but the "exactly once per trigger" contract fails.

**Fix:** (1) add `lastOverflowYearIndex/lastOverflowDay` per facility and skip a marked crossing; (2) reset only after a real draw below a documented freeboard threshold; (3) keep the ongoing alert, stop the repeat cash posting, and add a multi-night regression.

### PO-3 — Compounding cannot be exercised in the default scenario (source-verified + runtime-probed)

**Where:** `src/farmbench/engine/livestock-husbandry.ts:1490-1500`; wrapper `finance/lifecycle-night.ts:51`.

**Observed:** the helper no-ops unless `rulesetId === 'realism_v1'` or `enableDisposalCompounding === true`. The probe confirmed `disposalCompoundCharge(3) = {fineCents:5063, outbreakProbability:0.09}` and pathogen `enteric`, so the math is genuine — but a plain `--seed 1` run shows only the flat 15,000-cent path. This is a test-design gap, not a logic defect.

**Fix:** stage with realism enabled (or the seam flag), record both regimes, and optionally expose `compoundingEnabled` in `get_waste_status`. No physics change.

## Design / documentation

### PO-4 — Wrong night-fill authority attributed to `dailyManureKg` (source-verified)
`manure-storage.ts:419-427` is the per-head estimator; `:459-462` fills from the herd-pool delta via `manureReconciliation`. Fix: name `herdManureKg`/`manureReconciliation` as settlement authority in `lat.md/environmental-systems.md#Manure storage and valorization` and label `dailyManureKg` advisory. No source change.

### PO-5 — Section-id drift (source-verified)
`lat.md/environmental-systems.md:45` has heading `## Manure storage and valorization`, not `#Manure storage`. Fix the prompt/document index reference, not the doc.

## Verified as guarded

- Facility registration is priced/bounded (`registerManureFacility:297-344`); no free haul (`haulManure:592-688` checks inventory, annual cap, freight funds, one settled lot).
- Compounding math is genuinely compounding and capped (`disposalCompoundCharge:1464-1481`, `DISPOSAL_COMPOUND_PATHOGEN:1413`, seeded outbreak draw).
- Predation coupling is live (`predationIntroductionMultiplier:718-737` → `livestock-tick.ts:906`).
- Pre-overflow warning reaches observation (`manureAlerts` → `observe-views.ts:2938` → `buildObservation`).

## Suggested verification after any future fix

Seed-1 dispatcher probe: register a tiny pit with a large herd, advance several nights without hauling, assert one `fines` posting and no duplicate notice; property test that a synthetic level corruption throws at the next Night close; realism-seeded probe leaving a `death` movement undisposed for 3+ days.
