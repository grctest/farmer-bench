# Stage 6 — Gate independence

The agent needs each gate failure, on its own, to block the premium. In the bound path the composition is correct — `allMet` requires every boolean, so any one false value makes `passedSpec` false and the failed-lot price is paid. The problem is reachability and authority: isolation cannot be made false, refuge is waived unless attested, off-type is a purchase input, and the whole gate chain can be bypassed by supplying `passedSpec` without a bound contract.

## What works

- `specialtyIdentityGates` composes all six booleans with `Object.values(gates).every(Boolean)` (`src/farmbench/engine/specialty-contracts.ts:621-629`); `specialtyIdentityFailures` (`:632-638`) names every false gate. The unit tests in `tests/unit/engine/credit-insurance-specialty-contracts.test.ts:245-282` and `tests/unit/engine/agent-readiness-v2-crossfile.test.ts:237-254` verify good/bad gate sets and helper arithmetic.
- The settlement handler uses that same composition for the bound case: `passedSpec = gates?.allMet === true` when `usesPersistedGates` (`src/farmbench/tools/registry/markets-specialty.ts:703-712`), and pays the failed-lot amount when any gate fails (`:817-820`). The gate result is echoed as `identityGates`/`identityFailures` with `enablingTool:'sample_lot'` (`:941-944,971-974`).
- Cleanout, off-type and audit failures are genuinely reachable from state: omitting `manage_sprayer clean` leaves `cleanoutHoursLogged < cleanoutHoursRequired` (`:258-262`), saved/low-purity seed flips `offTypePct > 0.02` (`:263-265`) and `stewardshipAuditPassed:false` (`:243-246,272`), and each flips `allMet` to false. `refugeComplianceMet` is activated when the agent attests `refugeAcres`/`refugeTotalAcres` at seed order (`src/farmbench/engine/input-market.ts:714-724`).
- Caller copies of the gate inputs (`cleanoutHoursLogged`, `cleanoutHoursRequired`, `offTypePct`, `isolationDistanceM`, and `passedSpec` when bound) are explicitly listed as ignored (`markets-specialty.ts:798-808`), so a bound agent cannot overwrite state evidence at settlement ([[lat.md/tool-domains#Result codes]]).

## What is broken or missing for an AI agent

- **F-01 — the independence test fails at the authority seam.** With no contract and no `lot.specialtyIdentity`, `usesPersistedGates` is false and `passedSpec` is taken verbatim from `input['passedSpec'] === true` (`markets-specialty.ts:703-712`). Every gate can be false/irrelevant and the premium is still paid. No shipped exploit bot covers this (`src/farmbench/validity/engine-exploits.ts:125-140`), and `tests/unit/tools/wave-b-premiums.test.ts:155-174` entrenches it.
- **F-02 — isolation independence is fictional.** `isolationDistanceM` is always the required 50 m in every production path (`:241-242,257`), so `isolationDistanceMet` (`:600`) always returns true; failing "each gate in turn" cannot include isolation without direct state surgery.
- **F-07/F-08 — refuge and off-type independence depend on caller attestation.** Both inputs originate in `order_input` options (`src/farmbench/tools/registry/inputs.ts:161-168,177-179`); refuge defaults to waived (`specialty-contracts.ts:616-618`) and off-type is recomputed from purity at settlement rather than from the persisted sample (`markets-specialty.ts:263-265,695-702`). An agent that simply omits refuge acreage removes that gate from the independence set entirely.
- **F-02 — cleanout gate can false-fail in later years** because required hours count all work-order machines while logged hours count only current-year cleanouts (`:215-231`); a conforming agent can lose the premium for a bookkeeping reason unrelated to identity.
- There is no "gate independence" test at the tool level: the unit tests call the helpers directly, not `settle_specialty_contract` with one gate failed at a time ([[lat.md/validity#Exploits, metamorphic, and counterfactual]]).

## How to fix

- Eliminate the unbound `passedSpec` path (F-01) and add a six-arm metamorphic test that calls `settle_specialty_contract` through `invokeTool` with exactly one persisted identity field failed per arm, asserting `payableCents` drops to the failed-lot amount each time.
- Make isolation writable (F-02), refuge non-waivable for programmes that list a refuge document (F-07), and settlement read the persisted sample (F-08).
- Restrict `cleanoutHoursRequired` to the current crop year's machines and add a deterministic two-year test that a fully cleaned field still passes.

## Evidence

Source-verified: `specialty-contracts.ts:580-638`; `markets-specialty.ts:215-231,241-262,263-265,695-712,798-820,941-944,971-974`; `inputs.ts:161-168,177-179`; `input-market.ts:714-724`; `tests/unit/engine/credit-insurance-specialty-contracts.test.ts:245-282`; `tests/unit/engine/agent-readiness-v2-crossfile.test.ts:237-254`; `tests/unit/tools/wave-b-premiums.test.ts:155-174`; `engine-exploits.ts:125-140`. Probe limitation: F-12. [[lat.md/compliance-trade#Specialty contracts and identity preservation]] [[lat.md/validity#Exploits, metamorphic, and counterfactual]]
