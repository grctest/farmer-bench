# Findings and fixes

Severity scale: **High** = the lens's round trip can silently differ or its evidence is
impossible to produce; **Medium** = interface/verifier inconsistency; **Low** = latent.
Every finding cites source symbols and the caller chain. No runtime probe was executed
(`prompt_results/_rerun/RULES.md`).

## P1 (High) — The units profile does not round-trip most displayed area fields

**Evidence.** `displayAreaFields` converts ten `AREA_KEYS` from acres to hectares for display
(`runner/perturbation.ts:282-297`, called at `providers/prompt.ts:617-620`). On the way back,
`translateMetricAreas` converts only `area_hectares`/`areaHectares` unless `unitsHint` is
true (`perturbation.ts:150-177`), and the only live callers pass no hint:
`translatePerturbedCall(call, options.perturbation)` at `providers/session.ts:959-961` and
`runner/play.ts:224`. `unitsHint: true` is never passed anywhere in `src` or `tests`.

**Impact.** An agent that echoes a displayed hectare value under the same argument key
(e.g. `totalAcres`, `baseAcres`, `zoneAcres`) submits a value 2.47× too large. The prompt's
instruction only covers the literal `acres` key (`perturbation.ts:224-227`).

**Fix.** Pass `unitsHint: true` for the `units` profile in `runProviderDay` and play, or
reduce `displayAreaFields` to the keys `translateMetricAreas` reverses. Add a property test
over `AREA_KEYS`: `translate(display(v)) ≈ v`.

## P2 (High) — The CLI probe cannot exercise renamed calls

**Evidence.** `cli/commands/run.ts:190` defaults to `noop_loop`; `runDispatcherNoopYears`
accepts `perturbation` but only records it as out-of-band provenance and never passes it to
`createSession` (`runner/dispatcher-scripted.ts:64-96`), invoking only `end_phase`/`end_day`.
The `scripted_farm_year` branch drops `--perturbation` entirely (`run.ts:292-307`).
Translation is only reached in `providers/session.ts:959-961` with a model.

**Impact.** The named baseline-vs-renamed probe proves nothing about the round trip, and a
naive hash diff would either show no difference (correct, but vacuous) or a provenance-only
difference if a caller stamps the profile into hashed run config. The three inspection
tools named by the prompt are never called.

**Fix.** Add a scripted dispatcher round-trip probe: feed a recorded alias batch through
`translatePerturbedCall`, dispatch both baseline and translated batches on twin runs, and
compare `stateHash` and the `get_field_status`/`get_work_orders`/`get_observation` payloads.
Wire it into the `run` CLI as an explicit `--driver perturbation-roundtrip`.

## P3 (Medium) — Renamed interface is applied inconsistently

**Evidence.** Tool names are aliased only in the available-tools line
(`perturbation.ts:214-220`) and native schemas (`providers/prompt.ts:1076`). The core
cheat-sheet renders canonical names (`providers/prompt.ts:945-990`, using `name` directly),
as do alert `enablingTool`s, opportunity hints, protocol lines
(`providers/prompt.ts:140-152`) and prior-batch summaries.

**Impact.** The `renamed` experiment is not a clean renamed interface; the model sees a mix of `foo` and `foo_v2`. Translation accepts both, so calls still dispatch, but the measured behavior cannot be attributed to rename handling.

**Fix.** Alias every model-visible tool mention at render time (cheat-sheet, observation
enabling-tool fields, protocol hints) and translate all of them back; or explicitly scope the
profile to "available list only" in the docs and the profile description
(`perturbation.ts:50-54`). Add a prompt test asserting no unaliased canonical name remains.

## P4 (Medium) — V12 profile-parity verifier has no implementation or producer

**Evidence.** `ValidityVerifiers.verifyProfileParity` (`validity/gates.ts:107-110`) is consumed
by `evaluateDisclosure` (`gates.ts:609-651`), but `createProductionVerifiers` does not
provide it (`validity/production-verifiers.ts:107-130`), no code supplies
`disclosure.profile` hashes, and `requireProfileParity` is never set true
(`gates.ts:124`, `548`, `617`). `lat.md/validity.md#Independent verifiers` calls it optional.

**Impact.** The documented independent recomputation of baseline-versus-renamed canonical
hashes does not exist in practice; a canonical mismatch between profiles could not fail a
release.

**Fix.** Implement the verifier from a replayed call script, emit the profile hashes from
the season evidence assembly, and set `requireProfileParity` for release. Because the hook
only sees two hashes, define the hashes over a normalized state (excluding out-of-band and
run-config provenance).

## P5 (Low) — Rename inverse is ambiguous for names ending in `_v2`

**Evidence.** `canonicalToolName` strips the suffix whenever `name.endsWith('_v2')` and is
longer (`perturbation.ts:132-141`); `perturbedToolName` always appends
(`perturbation.ts:111-118`). A canonical tool literally named `foo_v2` would be corrupted on
translation, and double-aliasing is not idempotent.

**Impact.** Latent: no current registry tool ends in `_v2`.

**Fix.** Build the rename map from the canonical registry (`Map<canonical, alias>`) and invert
it exactly, rejecting alias collisions at construction; or use a prefix that canonical names
cannot contain.

## P6 (Low) — `reordered` translation reverses object keys, which is not semantic

**Evidence.** `reverseKeys` (`perturbation.ts:190-195`) rebuilds the argument object in
reverse insertion order. Handlers read by key, so the result is identical; the only real
presentation effect is `reorderSchemaProperties` for native schemas
(`perturbation.ts:308-319`, `providers/prompt.ts:1078`). The text cheat-sheet keeps canonical order because `parameterOrder` is never passed (`providers/prompt.ts:967-975`; `session.ts` sets `includeToolSignatures: true` only).

**Impact.** The profile's description ("Parameter lists are presented in reverse order",
`perturbation.ts:63-69`) is true for native schemas but not for the text prompt; the translation step is a no-op dressed as a restoration.

**Fix.** Reorder the cheat-sheet arguments for the profile too (pass `parameterOrder:
'reversed'`), and drop `reverseKeys` from translation or document it as harmless.
