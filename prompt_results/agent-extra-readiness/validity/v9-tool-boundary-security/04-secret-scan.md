# Stage 04: Secret scan — real credential values in a public payload

Audit lens: the V9 evidence record is genuinely produced by tool-boundary and seed-disclosure checks that can fail a release. This stage traces one step of the agent's `--seed 1` operational loop against **current** source. No source, test, config, lat.md, or golden artifact was modified by this audit.

## What works

`secretExposureScan` (`capabilities.ts:108-120`) scans serialized payloads for real secret values; `capabilityEnforcementReport:241-244` calls it with `secrets`/`publicPayloads` ([S]). `validity-gates.ts#secretScanInputFromArgs:469-483` reads `--secret` and `--public-payload` and passes them in self-check (`:276-285`) and collect (`:562-571`) ([S]). Probe: `secrets:['sk-live-123']` + payload containing it → `exposedSecrets:['sk-live-123']`, `pass:false` ([R]).

## What is broken or missing for an AI agent

Supplying real secrets is operator-driven; with no flags the default empty list is honored and a credential under a benign key is not detected ([S]). No environment-based secret ingestion exists for the gate ([S]).

## How to fix it

Allow `FARMBENCH_PUBLIC_SECRET_VALUES` (or equivalent) env ingestion for release automation and fail closed when a publication path supplies no secrets to scan ([S]).

## Evidence

Probe with and without secrets ([R]); CLI input source ([S]).

## Design references

- `lat.md/validity.md#Independent verifiers` (43-47) — gates recompute, not trust booleans.
- `lat.md/design-decisions.md#Gameability resistance` (59-65) — stub evidence must not pass V9.
- `lat.md/public-api.md#Tool envelopes` (17-23) — declared tool boundary.
- `lat.md/validity-evidence.md#Capabilities and disclosure` (21-25) — probes, scan, parity.
- `README.md`.
