# Stage 4 — Cap computation

`phaseAncillaryCapCents` must be applied consistently to every call and reflect documented phase rules.

## Intent (docs)

`lat.md/enterprise-economics.md#Ancillary income` describes per-phase caps; `lat.md/finance-night.md` covers nightly settlement.

## Source-verified

- `PHASE_CAP_CENTS` (`ancillary-income.ts:22-27`) publishes morning 6,000 / afternoon 9,000 / evening 4,500 / night 3,000 cents. `phaseAncillaryCapCents:46-52` is the single reader and throws on an unknown phase.
- Live callers: `cappedAncillaryIncomeCents:77`, `ancillaryDominanceGuard:197`, and `record_ancillary_income` at `finance.ts:2136`. All three use the same table.
- The tool maps the night phase to `evening` for cap purposes (`finance.ts:2118-2120`), so a Night call uses the 4,500-cent evening cap rather than the nominal night cap of 3,000. This is intentional in code but means the published night cap is never applied through the public tool surface.
- Per-phase accumulation is keyed by `capPhase`/`capDay` in `state.extendedSystems.ancillary` (`finance.ts:2129-2137`), so a second call in the same phase sees `remainingCap = cap - alreadyRecorded`.

## Verdict

**Functional with one inconsistency.** Caps are applied uniformly on the live path; the `night` cap entry is dead for tool-driven play because Night calls are remapped to `evening` (F3).
