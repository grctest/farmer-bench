# Verification and method

## Scope

- Project: `/workspace/farmer-bench` (FarmBench), current `realism_v1` tree.
- Lens: at-most-once ecosystem-credit settlement across the explicit tool and Night auto-settlement.
- Fixed setup for any cited probe: `--seed 1`, 365-day season, public tool surface.

## What was done

- Read `README.md`, `lat.md/marketing-channels.md#Ecosystem markets`, `lat.md/finance-night.md#Lifecycle and structure wear` (with the surrounding Night ordering), `lat.md/enterprise-economics.md#Diversified enterprises`.
- Traced all writers and readers of the `credits settled` marker, `ecosystemCreditPaymentCents` callers, both Night settlement passes and their composition (`finance-system.ts`, `lifecycle-night.ts`, `compliance.ts`), the explicit tool, `claimPayoutCents` and `settleEnergyContracts`.
- Checked the scored NAV fold (`ecosystemCreditsNavCents`, `scoring.ts`) against the display readout.
- Re-verified every finding at its cited source location.

## Evidence classes

- **source-verified** - file/symbol pair plus live-caller chain. Used for every finding.
- **fixed-seed dispatcher probe** - not used; the overnight re-run rules forbid the app, dispatcher probes and the full test suite. The probe design and expected result are documented in `05-dual-path-probe.md`.

## Not probed (environment restriction, not a source finding)

- No `--seed 1` dual-path settlement, no Night close, no test suite, no model provider. Runtime is marked **not re-probed**.
- No EIO/mount errors occurred in this target folder; no path was skipped.

## Reading limits

- Focus docs were read in full; source was read at the cited ranges.
