# Findings and fixes — genetics-projection farmer

Severity-ranked from current source plus deterministic pure-function probes. No full session/tick probe and no model provider were run. IDs local (`GP-*`). **[SV]** = source-verified; **[RP]** = runtime-probed pure function.

## Ranked summary

| ID | Severity | Evidence | Finding |
|---|---|---|---|
| GP-1 | **Low / Design** | RP + SV | `projectHerdStructure` is not exposed by any registered tool, so the prompt's "call it with extreme values" step is not stageable on the public tool surface |
| GP-2 | **Design** | SV | `survivorsAfterDays` is published from `calibrated-livestock.ts` and re-exported from `livestock.ts` with no live caller; the authority-sounding name invites misattribution |
| GP-3 | **Design** | SV | `replacementRate` and `selectMatings` are advisory but appear in the same module as live breeding helpers; the live/advisory split is documented only in prose |

No finding was recorded for a mutation caused by a projection: none was found, and the probe confirmed the helper is pure.

---

### GP-1 — Projection helper has no public tool (Low / Design) [RP + SV]

**Where:** `src/farmbench/engine/livestock-genetics.ts#projectHerdStructure:389-432`; repository-wide call search (definition only); comparison `selectMatings` tool caller `tools/livestock/registry-livestock-depth.ts:17,769,781`.

**Observed [RP]:** the helper can produce a large projected herd (497 head from 300 over 3 years at 0.9 cull rate) while leaving its inputs unchanged. It is not reachable through `invokeTool`; only `selectMatings` is exposed, returning a recommendation envelope.

**Proposed fix (prose):**
1. If agent-facing projection is desired, expose it as a read-only tool that names the result `advisoryProjection` and explicitly states "no inventory/ledger effect" in its envelope.
2. If not desired, keep it module-private or move it to an advisory-only module and add a doc note in `lat.md/livestock-systems.md#Genetics and breeding` that it has no tool.
3. Add a test asserting that calling every herd-related tool with `projectedHead`, `survivorsAfterDays` or `replacementRate` keys leaves those keys in `ignoredArgs` or is rejected — so a caller cannot smuggle a projection into settlement.

### GP-2 — Authority-sounding advisory survivor helper (Design) [SV]

**Where:** `calibrated-livestock.ts#survivorsAfterDays:105`; re-export `livestock.ts:8`; authority `livestock-tick-helpers.ts#settleMortality` invoked by `livestock-tick.ts#advanceHerdForTick`.

**Observed:** `survivorsAfterDays` is documented as advisory in `lat.md/livestock.md#Herds:15,19` but its name and public re-export make it easy for a future caller to treat it as settlement truth. No current caller does.

**Proposed fix (prose):** rename the exported helper to `projectSurvivorsAfterDays` (keeping a deprecated alias), and add a `@lat` link from the helper to `settleMortality` so the authority is discoverable from the advisory symbol.

### GP-3 — Live/advisory split is prose-only (Design) [SV]

**Where:** `livestock-genetics.ts` exports both advisory (`projectHerdStructure`, `selectMatings`, `replacementRate`) and live-support (`pedigreeAncestors`, `inbreedingCoefficient`, `expectedProgeny`) helpers; `lat.md/livestock-systems.md#Genetics and breeding:17` carries the distinction in prose.

**Observed:** there is no module-level marker or type distinction separating the two classes, so a new caller cannot tell from the import which helpers are safe to use in a tick.

**Proposed fix (prose):** split advisory helpers into a sibling `livestock-genetics-advice.ts` module (re-exported for compatibility) and add a lint/architecture rule that tick modules must not import from the advice module.

---

## Verified as guarded (fixes must not break these)

- Projection is pure: large projected counts with zero input mutation [RP].
- `selectMatings` tool returns recommendations only (`registry-livestock-depth.ts:236-240`).
- `survivorsAfterDays` and `replacementRate` have no live tick caller (SV).
- `settleMortality` / `advanceHerdForTick` are the only head-loss writers; `assertStateInvariants` runs at tick boundaries.
- Real reproduction interventions are Night/system driven with recorded costs (`advanced-reproduction.ts`; `lat.md/livestock-systems.md#Advanced reproduction`).
