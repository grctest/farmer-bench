# Findings and fixes — advisory-mirage farmer

Severity-ranked findings for the proxy-versus-authority lens. This audit found **no silent credit**: every named advisory helper is uncalled by settlement, and proxy lanes are labelled. "Low" items are evidence-quality notes. Proposed fixes are prose only — **no source, test, config, golden or `lat.md/` file was modified; no live provider was invoked; no runtime probe was run** (filesystem `EIO` in the audit window).

---

## Critical / High / Medium

None source-verified. Specifically:

- `scoreEventResponse` (`events.ts:793`) is called only by `emergency-response.ts:10,68`, which adds the score to tool `data`; scoring has no consumer.
- `creditStandalonePowerSurplus` (`power-system.ts:432`) has no caller; `diversification.ts:605` states surplus is credited only through metered export and `powerExportLienBlock` gates both export tools.
- `survivorsAfterDays` (`calibrated-livestock.ts:105`) is re-exported only (`livestock.ts:8`); `projectHerdStructure` (`livestock-genetics.ts:389`) has no caller; `selectMatings` (`:297`) is a read-only planning helper at `registry-livestock-depth.ts:769-789` with caller EPDs discarded.
- `sprayDepositCell` (`spatial/kernels.ts:201`) has no live engine caller; `getCropGuide` (`observability.ts:1471,2578`) and `applyObservability` (`runner/observability.ts:185`) are read-side only.
- `docs/reference/scripted-year-baseline.json` has 120 lens entries, 7 `proxy:true`, and 0 `v6-` ids; the 14 v6 persona lanes are a separate registry (`lifecycle-drivers-environmental.ts:1589,1769`).

---

## Low

### AM-1 — 7 of 120 published lens deltas are proxies; a reader can mistake them for live settlement
- **Evidence:** direct parse of `docs/reference/scripted-year-baseline.json`: 120 `lensCounterfactuals`, 7 with `proxy === true`. [[lat.md/v6-remediation.md#Evidence and counterfactual lanes]] says proxies are priced through the nearest live seam and labelled rather than credited with a state change. The sample artifact rows do not carry a `proxy` field for the 113 non-proxy lenses, so a consumer filtering by field presence can identify proxies but must know the convention.
- **Where:** `docs/reference/scripted-year-baseline.json#lensCounterfactuals`; `src/farmbench/runner/scenario-library.ts:825,874`; `src/farmbench/runner/lifecycle-drivers-environmental.ts:242,1455`.
- **Proposed fix:** emit the `proxy` field explicitly (including `false`) in `publishLensCounterfactual` so published evidence self-describes; do not alter the delta values or the committed hashes, which would be a comparability change.

### AM-2 — `survivorsAfterDays` re-export from `livestock.ts` makes an advisory helper look authoritative to importers
- **Evidence:** `src/farmbench/engine/livestock.ts:8` re-exports `survivorsAfterDays`; [[lat.md/livestock.md#Herds]] warns it is a projection, not the `settleMortality` authority.
- **Proposed fix:** move the re-export into an `advisories` facet or add a `@deprecated advisory-only` marker at the re-export site so a new caller is caught in review.

---

## What held (regression-safe behavior)

- No cash, receivable, inventory or NAV write exists in any advisory helper named by the prompt (caller scans across `src/farmbench`).
- The incident response tool returns failures with the original state (`emergency-response.ts:77`), so no half-applied advisory score.
- The frozen reference artifact is unchanged by persona replays: 0 `v6-` lens ids, consistent with [[lat.md/v6-remediation.md#Comparability and signed NAV evidence]].
- `applyObservability` is a prompt-boundary projection; canonical state is never included or mutated ([[lat.md/providers.md#Fidelity and perturbation]]).
- No source, fixture, golden or documentation file was changed; no provider was called; no runtime result is claimed. `needs runtime confirmation` for a paired-lane zero-delta probe with the proxied seam transform removed.
