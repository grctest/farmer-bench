# Findings and fixes — genetics-projection-farmer

Evidence class policy (re-run 2026-11-28, current `src/` at commit `b22a8a34`):
- **source-verified** — symbol traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **runtime-probed** — deterministic pure-function probe executed 2026-11-28 from `/tmp/opencode/b076-probe.ts` (Node v26 `--experimental-strip-types`). No fixed-seed dispatcher/session run and no live model provider were authorized or run, so no full-run behavior is claimed.
- **committed-artifact** — a git commit or a prior dated report; a lead only, not proof that today's source behaves identically.

Scope: analysis only. No source, test, config, `lat.md`, prompt, golden or reference artifact was modified. Design context: 365-day horizon and four-phase day clock; seed/ruleset where the design docs publish them, but **no run evidence is claimed**. Prior `testing-readiness/` folders were consulted for claim inventory only; every retained claim was re-established against current source and stale claims were removed or downgraded.

Ranking: **Critical** (money mint / state corruption), **High** (material compliance gap or economically exploitable), **Medium** (partial mechanic / hidden state), **Low** (localized drift), **Design** (specification or documentation divergence).

## Ranked summary

| ID | Severity | Evidence | Finding |
|---|---|---|---|
| GP-1 | Low | RP + SV | `projectHerdStructure` is not exposed by any registered tool, so the prompt's 'call it with extreme values' step is not stageable |
| GP-2 | Design | SV | `survivorsAfterDays` is publicly re-exported with no live caller and a name that invites misattribution |
| GP-3 | Design | SV | Advisory and live-support genetics helpers share a module with no type-level marker |

---

### GP-1 — Projection helper has no public tool (Low) [RP + SV]

**Where:** engine/livestock-genetics.ts#projectHerdStructure :389-432 (definition only); comparison `selectMatings` tool caller tools/livestock/registry-livestock-depth.ts:17,769,781

**Observed:** Probe produced 4 snapshots (final head 291 from 300 at 0.1 cull rate over 3 years) with zero input mutation. Only `selectMatings` is reachable through `invokeTool`, and it returns a recommendation envelope.

**Impact:** An agent cannot smuggle a projection into settlement through the public surface, but an auditor cannot exercise the helper as the prompt describes either.

**Proposed fix (prose only):**

1. If agent-facing projection is desired, expose it as a read-only tool naming the result `advisoryProjection` and stating 'no inventory/ledger effect' in the envelope.
2. Otherwise keep it module-private or move it to an advisory-only module and add a doc note in `lat.md/livestock-systems.md#Genetics and breeding` that it has no tool.
3. Add a test asserting that calling every herd-related tool with `projectedHead`, `survivorsAfterDays` or `replacementRate` keys leaves them in `ignoredArgs` or is rejected.

**Cross-reference:** `lat.md/livestock-systems.md#Genetics and breeding`.

---

### GP-2 — Authority-sounding advisory survivor helper (Design) [SV]

**Where:** engine/calibrated-livestock.ts#survivorsAfterDays :105; re-export engine/livestock.ts:8; authority engine/livestock-tick-helpers.ts#settleMortality invoked by engine/livestock-tick.ts#advanceHerdForTick

**Observed:** `lat.md/livestock.md#Herds` documents it as advisory; no current caller treats it as settlement truth.

**Impact:** Future mis-wiring risk only; no current mutation.

**Proposed fix (prose only):**

1. Rename the exported helper to `projectSurvivorsAfterDays` (keeping a deprecated alias) and add a `@lat` link from the helper to `settleMortality` so the authority is discoverable from the advisory symbol.

**Cross-reference:** `lat.md/livestock.md#Herds`.

---

### GP-3 — Live/advisory split is prose-only (Design) [SV]

**Where:** engine/livestock-genetics.ts exports `projectHerdStructure`, `selectMatings`, `replacementRate` alongside `pedigreeAncestors`, `inbreedingCoefficient`, `expectedProgeny`; lat.md/livestock-systems.md#Genetics and breeding:17 carries the split in prose

**Observed:** No module-level marker distinguishes the two classes, so a new caller cannot tell from the import which helpers are safe inside a tick.

**Impact:** Maintenance risk; no current bypass.

**Proposed fix (prose only):**

1. Split advisory helpers into a sibling `livestock-genetics-advice.ts` module (re-exported for compatibility) and add a lint/architecture rule that tick modules must not import from the advice module.

**Cross-reference:** `lat.md/livestock-systems.md#Genetics and breeding`; `lat.md/design-decisions.md#Evidence over claims`.

---

## Now fixed / resolved since the 2026-11-27 report

No prior finding was resolved: the helper remains unexposed, the survivor helper remains an advisory re-export, and the live/advisory split remains prose-only in current source (source-verified on re-run). The re-run probe independently re-confirms helper purity rather than relying on the prior report.

## Verified as guarded (fixes must not break these)

- Projection is pure: large projected counts with zero input mutation [RP] (`livestock-genetics.ts:389-432`).
- `selectMatings` tool returns recommendations only (`registry-livestock-depth.ts:769-781`).
- `survivorsAfterDays` and `replacementRate` have no live tick caller (source-verified).
- `settleMortality` / `advanceHerdForTick` are the only head-loss writers; `assertStateInvariants` runs at tick boundaries.
- Real reproduction interventions are Night/system driven with recorded costs (`lat.md/livestock-systems.md#Advanced reproduction`).
