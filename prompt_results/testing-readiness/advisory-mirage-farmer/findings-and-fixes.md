# Findings and fixes — advisory-mirage farmer (re-run 2026-11-28)

Ranked by severity. Evidence: `S` source-verified, `R` runtime-probed, `A` committed-artifact (published JSON parsed directly). No source, test, config, golden, prompt or `lat.md/` file changed; no live provider invoked.

## Open findings

### F-1 — LOW — non-proxy lens rows omit the `proxy` field (`S`,`A`)

`publishLensCounterfactual` spreads `{ proxy: true }` only when `result.proxy === true` (`runner/scenario-library.ts:874`), so the 113 non-proxy rows in `docs/reference/scripted-year-baseline.json` omit `proxy`. A consumer filtering by field presence must know the convention to identify the 7 proxies.
**Fix:** emit `proxy: result.proxy === true` explicitly for every row. Do not alter delta values or committed hashes (that would be a comparability change).

### F-2 — LOW — `survivorsAfterDays` re-export looks authoritative (`S`)

`engine/livestock.ts:8` re-exports the advisory `survivorsAfterDays` alongside settlement helpers; the docs warn it is a projection, not the `settleMortality` authority.
**Fix:** move the re-export into an `advisories` facet or add a `@deprecated advisory-only` marker at the re-export site.

## Now-fixed (prior findings resolved in current source)

- **No hidden advisory credit — FIXED/confirmed.** All named advisory helpers remain uncalled by settlement: `scoreEventResponse` (tool `data` only), `creditStandalonePowerSurplus` (no caller), `survivorsAfterDays`/`projectHerdStructure`/`selectMatings` (planning-only), `sprayDepositCell` (no live caller), `applyObservability` (read-side). Verified `S`.
- **Proxy labeling — FIXED/confirmed.** 7/120 published lenses carry `proxy:true`, 0 `v6-` ids; the v6 lanes are a separate registry. Verified `A`,`S`.

## Regression-safe behaviour confirmed

- No cash, receivable, inventory or NAV write exists in any advisory helper named by the prompt `S`.
- Incident response failures return the original state `S`.
- Frozen reference artifact unchanged by persona replays `A`.
- `applyObservability` never mutates canonical state `S`.
