# Comparability

Scope: standard hash stability with/without realism code, within-ruleset NAV comparability, realism divergence, and cross-relevance to recorded v2 findings.

## Reachable and verified

- Standard and realism runs on seed 1 hash differently (expected): standard opening/3 ticks `a103cd89… / 657172ff… / 0a462b4a… / 0bc937b4…`; realism/cellM1/cohort `245d60cc… / b270dffd… / d5978604… / c5f89e2f…`. They were never placed in one comparison.
- Standard default runs are deterministic across seeds in the sense that the opening hash is identical for seeds 1 and 2 (`a103cd89…`), with later hashes diverging by seed as expected.
- `catalogSystemOptions` (`systems.ts:67-94`) returns `{}` for standard and `{equipment, climateCatalog, supplyShocks, ecosystemPrograms}` for realism. Probe: `createStandardSystems(realOpt)` names include `supplyShocks`; standard system set does not. This is the v2 `crops-only-farmer` F-15 finding (realism adds unannounced physics) — still open in the current tree.
- Divergence guard works (see [night-ticks.md](night-ticks.md)).

## Not reachable / broken

- **Explicit standard flags change the hash.** Probe (both seeds 1 and 2): `createRun({seed})` vs `createRun({seed, rulesetId:'standard', spatial:{cellM:10}, livestockDetail:'herd'})` produced different opening and per-tick hashes. Cause: the explicit path stores `runConfig` on state (`facade.ts:104-139`, `run-config.ts:336`), and `stateHash` hashes the whole state. This contradicts "standard runs are bit-identical with or without the realism code present" when flags are passed explicitly, and matches v2 `crops-only-farmer` F-14. The CLI passes `rulesetId` whenever `--ruleset standard` is given (`cli/commands/run.ts:176-177,199`), so the flagged CLI path is affected.
- `resolveLivestockDetail('standard','individual')` returns `individual` (`run-config.ts:121-124`), combining with the individual-detail crash into a second reason the explicit-flag path is unsafe.
- NAV within a ruleset remains comparable in the sense that `zoneCropValues` (`realism/zone-nav.ts:19`, called at `scoring.ts:542`) falls back to the field stand when no zone stands exist, preserving the standard branch. The prompt's "NAV and scoring comparable within the ruleset only" guardrail was respected; cross-ruleset NAV ranking was not attempted.

## Cross-relevance to agent-readiness-v2

- `agent-readiness-v2/README.md` records F-14/F-15 as still open for crops-only; both confirmed here.
- `agent-readiness-v2/cow-farmer/findings-and-fixes.md:139-140` records `F22 — realism_v1 tick cost (not re-benchmarked)`. This audit did not re-benchmark a 365-day individual-detail season because it crashes; the cost question is moot for `individual` and remains open for `cohort`.
- `agent-readiness-v2/precision-agronomy-farmer/findings-and-fixes.md` records PA-2/PA-4/NEW-2 around zone readers. Current `get_zone_detail` now falls back to `managementZones` (`observability.ts:234`), while `describeFieldZones` still reads only `field.zones` (`field-zones.ts:469`). So one v2 finding appears fixed and one remains; both are cited rather than re-litigated.
- Hidden-truth hygiene: v2 PA-1/PA-8 (advice strips `truth`, scout noise) were not re-tested here; no new leak was observed in the realism tools, which page and bound their outputs.

## Classification

**Unguarded / broken** for explicit-standard comparability. **Guarded** for within-ruleset determinism and divergence detection.

## Sources

- Design: `lat.md/architecture#Rulesets and comparability`, `lat.md/design-decisions#Comparability contracts`, `lat.md/design-decisions#Realism behind data presence`, `lat.md/validity-evidence#Archive and drift comparison`, `lat.md/scoring#NAV and outcomes`.
- Code: `src/farmbench/engine/facade.ts#createRun`, `#endPhase`, `#snapshot`; `src/farmbench/engine/run-config.ts#resolveLivestockDetail`, `#applyRunConfigToState`; `src/farmbench/engine/systems.ts#catalogSystemOptions`; `src/farmbench/engine/tick.ts#assertSameSystemSet`; `src/farmbench/engine/scoring.ts#cropAssetValues`.

## Probe evidence

`probe2-comparability.ts` (all hashes, system-set keys, guard throw); `probe1` opening hash for realism.
