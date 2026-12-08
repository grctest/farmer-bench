# Findings and fixes

## Resolved since prior audit

No prior audit folder exists under `prompt_results/` for this prompt; nothing to resolve.

## F1 — Combustion-spread dust cleanup has no live caller (Medium)

- Evidence class: **source-verified**.
- Symbol: `cleanStorageStructure` (`src/farmbench/engine/infrastructure-assets.ts:2103`); no caller in `src/farmbench` (grep). Combustion spread is live (`applyStorageCombustionNight`, `:2793`, called `:3289`) and damages barn/shed structures and posts liability (`:2880-2918`).
- Why it matters: the N8 recovery in this prompt ("cleanStorageStructure cost and isolation post once") cannot be exercised by an agent; dust keeps driving future explosions.
- Exact fix: expose `cleanStorageStructure` through a public tool (e.g. `manage_forage`/`manage_storage` action) and assert idempotent single post.
- Positive regression: dirty structure → cleanup tool → dust cleared, one cost posted.
- Negative regression: second cleanup → no second post.
- Re-verified: `infrastructure-assets.ts:2103, 2793, 3289` (source-verified). Still no caller of `cleanStorageStructure` anywhere in `src/` or `tests/`; the combustion Night pass is live.

## F2 - Implement-specific (roller/mulcher) consequences not fully traced (Low, scope note)

- Evidence class: **source-verified** (catalog only) / **not re-probed**.
- The roller (`equipment.json:555`) and mulcher (`:582`) exist as catalog implements, but their misuse/cover-termination consequences were not traced end-to-end in this audit. No gap is asserted; this is an explicit coverage limit.
- Fix: extend an audit with `terminateIntercrop`/cover paths before claiming full coverage.

## New findings (enhancement pass)

## NEW-01 - Repeated forage lab tests compound the RFV revaluation

- **Severity:** Medium
- **Evidence class:** source-verified
- **Location:** `testForageLot` (`src/farmbench/engine/forage.ts:1329-1382`) and the revaluation in `advanceForageNight` (`forage.ts:822-845`).
- **Why it matters:** each resolved test multiplies the lot's *already revalued* `valueCentsPerKg` by `rfvFactor` (`Math.max(0.6, Math.min(1.2, rfv / 100))`) and writes it back to the lot record; nothing refuses a second test or unwinds the previous factor. Two tests at RFV 80 leave 0.8 x 0.8 = 0.64 of the base value instead of 0.8, and the inventory `valueCents` is rewritten each time. Since `rfv` is derived from persisted `qualityPct` plus seeded noise, repeated 4,500c tests compound the factor geometrically - downward in the common case, upward once RFV exceeds 100 - rather than applying one factor to the base value.
- **Exact fix:** keep the baling-time `baseValueCentsPerKg` on `ForageLotRecord` and set `valueCentsPerKg = base * rfvFactor` from the latest result (never multiply the current value); or refuse `testForageLot` when a resolved test already exists for the lot unless the prior factor is first unwound.
- **Positive regression:** base 18c/kg, test RFV 80 → 14.4c/kg; second test RFV 80 → still 14.4c/kg (not 11.52).
- **Negative regression:** second test RFV 90 → 16.2c/kg (single factor from base), and the inventory lot value equals quantity x 16.2.

## Enhancement pass summary

| ID | Disposition | Note |
|---|---|---|
| F1 | Confirmed | `cleanStorageStructure` still callerless; combustion Night path still live |
| F2 | Confirmed | Remains an explicit coverage limit, not a defect |
| NEW-01 | New | Repeated lab tests compound the RFV factor on lot value |
