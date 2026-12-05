# Verification — species-chore steward (76)

Method: source-first audit. **Not re-probed**: no tests, lint, typecheck, `lat check`, scripts, providers, or shell were run (per operator HARD constraint); no fixed-seed dispatcher probe was authorized. Runtime success is therefore never claimed — only source-verified wiring/gates and source-derived arithmetic.

| Claim | Class | Evidence (file:symbol) |
|---|---|---|
| Exactly one entry each for register/perform/get_species_status/dispose eggs; M/A/E + `*` phases | source-verified | `tools/registry/species-husbandry.ts:21-128`; spread once `tools/registry.ts:98,183` |
| Repeat registration `PRECONDITION_FAILED`; chore implicitly enables seam | source-verified | `engine/species-husbandry.ts#registerSpeciesDetail:808-810`, `:293,524` |
| Same-tick duplicate chore blocked; cash pre-check; rejections non-destructive | source-verified | `species-husbandry.ts:296-314`; registry wrapper returns input state `tools/registry/species-husbandry.ts:71-75` |
| Intervals not enforced in handler | source-verified | `SPECIES_CHORES:177-241` vs handler guards :296-352 (no interval comparison) |
| Egg chore books accrued units only, creates `EGG-CHORE-*` lot at shared price | source-verified | `species-husbandry.ts:375-444`; `automation-effects.ts#EGG_CENTS_PER_DOZEN:52` |
| Small-flock (≤12 hens) egg collection impossible | source-derived arithmetic | dozen cap `species-husbandry.ts:389-399`: floor(head×0.08)=0 |
| `advanceSpeciesChoresNight` live on owner-only + hired paths | source-verified (grep) | `labor-system.ts#runNightDomainPasses:845`; callers :932 (owner-only), :1425 (hired) |
| `advancePredationNight` live both paths | source-verified (grep) | `labor-system.ts:836` inside same `runNightDomainPasses` |
| Walk inert without dog predation seam + assignment (F1 substance) | source-verified | `species-husbandry.ts:465-481,590-600`; `predation.ts:403-417,272-294,327` |
| Observation merges species alerts; projection cap 8 | source-verified | `observe-views.ts:3394,4116-4119`; `species-husbandry.ts:768` |
| Dog publicly buyable (`guardian_dog`, working-dog cap) | source-verified | `registry-livestock-sales.ts:1534,1781` (grep); `detailKindFor:270` |
| 365-day profitability / repeatability at runtime | **not re-probed** | no probe authorized; stage 07 economics are arithmetic only |
| Provider exported-schema parity for aliases | **not re-probed** | handler aliases verified (`stringArgAny`); fallback schema not executed |
| Prompt-note F1 exact mechanism (walk writes filtered control) | historical — superseded | current walk writes no control; filtering at `predation.ts:403-405` applies to legacy controls |

Lat handling: `lat_locate` returned no matches for all named section queries; design intent was taken from direct reads of the §1 lat files listed in README. `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `navigation.md` are absent directly under `lat.md/` (glob-verified) — noted as documentation drift, not treated as evidence.
