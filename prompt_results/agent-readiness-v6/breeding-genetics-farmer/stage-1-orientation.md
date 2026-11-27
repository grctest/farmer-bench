# Stage 1 — Orientation (breeding and genetics farmer)

**Stage verdict: Fully functional (technical).** Genetics, herd and advanced-reproduction reads are registered, provider-visible, and return state-derived EPDs, pedigree depth, inbreeding, protocol/transfer records and paging. No runtime probe; source-verified.

**Recorded context (not probed):** seed `1` example, `standard` ruleset, horizon 365 days.

## Evidence matrix

| Public tool/action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `get_genetics` | `cursor`, `limit` | `advancedSystemsToolEntries` `src/farmbench/tools/registry/advanced-systems.ts` | `getGeneticsStatus` `src/farmbench/tools/livestock/registry-livestock-depth.ts:700` | — | cursor/limit cap 200 | source-verified |
| `get_herd_status` | read, paged 25 | `foundationToolEntries` `src/farmbench/tools/registry/foundation.ts` | state-derived herd rows | Night herd tick | care-due reasons | source-verified |
| `get_advanced_reproduction_status` | read | `advancedReproductionToolEntries` `src/farmbench/tools/registry/advanced-reproduction.ts` | protocol/transfer records | `advanceReproductionNight` | `advancedReproductionAlerts` (no enablingTool) | source-verified |

## Complete trace

All three entries are single registrations in `TOOL_REGISTRY` (`registry.ts:578`) and provider-visible (`providerVisibleTools` :736). `getGeneticsStatus` pages `state.genetics.records` with `cursor` floored at 0 and `limit` capped at 200 (`registry-livestock-depth.ts:730-735`) and returns `ledgerCursor` for the next page. `pedigreeInbreedingPct` is computed from the same ledger at :787, so the readout and the mate-selection gate share one pedigree authority.

## Findings raised in this stage

- No blocking finding; BG-16 (alert enabling tool) is raised at stage 4.
