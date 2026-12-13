# Stage 1 - Orientation

Does the agent see which V1-V9 gate IDs exist and which require an independent verifier?

## Intended contract

`lat.md/validity.md#Publication gates` says ten gates (V1-V9, V13) cover fairness, completion, archives, scoring, feasibility, exploits, dominance, calibration, security and coverage, that V10-V12 are conditional, and that `GATE_NAMES` is authoritative. `lat.md/validity.md#Independent verifiers` says gates accept verifiers so published evidence is recomputed, and that V1, V3, V9 and V13 fail closed without them.

## What works

- The gate id union is complete and exported: `ValidityGateId` (`src/farmbench/validity/gates.ts:21-34`) enumerates V1-V13, and the public API re-exports it (`src/farmbench/public/ops-validity.ts`).
- `GATE_NAMES` (`src/farmbench/validity/gates.ts:270-284`) has an entry for all thirteen ids, so every emitted result carries a human name.
- The mandatory set is explicit (`MANDATORY_GATE_IDS`, `src/farmbench/validity/gates.ts:287-298`), the strict set is exported (`STRICT_RELEASE_GATE_IDS`, `:301-315`), and `missingMandatoryGateIds` (`:432-436`) names what is absent.
- The docs state which gates need verifiers and the code matches: `evaluateFairness` (`:654`), `evaluateArchives` (`:789`), `evaluateSecurity` (`:930`) and `evaluateCoverage` (`:956`) all require a verifier result to pass.

## What is broken or missing for an agent

1. `GATE_NAMES` is module-private (`const GATE_NAMES`, `gates.ts:270`) even though the doc calls it authoritative. An external agent or reviewer cannot import the canonical id-to-name map; only `ValidityGateId` is public.
2. There is no discovery surface. `farmbench --help` (`src/farmbench/cli.ts:20-67`) lists the `validity`/`publish` commands but no gate ids, no verifier requirements and no evidence schema. An agent must read source or `lat.md` to learn that V1/V3/V9/V13 need verifiers and that V10-V12 are conditional.
3. The strict profile is documented (`lat.md/validity.md#Default and strict publication profiles`) but not discoverable or selectable from the CLI: `evaluatePublicationGate` takes a `profile` argument (`src/farmbench/validity/publish-gate.ts:47-51`) and `src/farmbench/cli.ts:276-279` never passes it.

## How to fix

- Export `GATE_NAMES` (or a `validityGateCatalog()` accessor) from `gates.ts` and add it to the `ops-validity` barrel so the authoritative map is actually reachable.
- Extend the CLI help/usage for `validity`/`publish` with the gate ids, the verifier-backed subset and the `--strict` profile flag; wire `--strict` into `evaluatePublicationGate`.

## Evidence class

Source-verified. Runtime not re-probed.
