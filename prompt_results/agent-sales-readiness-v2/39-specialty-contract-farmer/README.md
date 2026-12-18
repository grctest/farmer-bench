# Specialty contract farmer — agent sales readiness audit

Lens: **programmes require filed documents and identity gates; caller marks must be ignored.**
Persona: an AI agent playing one fixed-seed 365-day season through the public tool surface
(`--seed 1`), running a specialty-programme farm, with no live model provider in the loop.

**Verdict: READY-WITH-GAPS.** The programme terms are the single engine authority the live
sale path reads, identity is rebuilt from persisted state, the identity gates really block
(observed), missing documents really refuse with the enabling tool named (observed), caller
identity/price marks are rejected at the boundary or echoed as ignored (observed), and the
premium posts to cash through a balanced ledger entry. The gaps are consequential: the IP
premium is scaled per lot unit, so a pounds-denominated dry-bean lot is paid about 60× the
published per-bushel premium; and the identity gates read the *live* seed lot, which planting
consumes, so a fully planted conforming lot can dead-end in `IDENTITY_GATES_FAILED` even
though `sample_lot` persisted its evidence. Several evidence inputs (isolation, first-order
refuge, tender cleanout) are caller-attested, and the signed-contract delivery obligation is
inert.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Terms readable; gate state only via a mutating sample; no contract/document view in observation. |
| 2 | Terms | [02-terms.md](02-terms.md) | One engine constant consumed by every live path; not catalog data, and two derivative tables drift. |
| 3 | Identity gates | [03-identity-gates.md](03-identity-gates.md) | Gates block a non-conforming lot (observed); seed-lot evidence is lost after planting. |
| 4 | Caller marks | [04-caller-marks.md](04-caller-marks.md) | Identity marks boundary-rejected; isolation/refuge/tender evidence is caller-typed. |
| 5 | Settlement | [05-settlement.md](05-settlement.md) | Premium posts to cash, not receivable; unit scaling and silent cap are the defects. |
| 6 | Tools | [06-tools.md](06-tools.md) | All six specialty tools registered and routed; slot reservation reports failure on success. |
| 7 | Probe | [07-probe.md](07-probe.md) | `--seed 1`: `MISSING_DOCUMENT`, `IDENTITY_GATES_FAILED`, forged marks rejected; no-contract route skips documents. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Value lands in cash/NAV; no receivable and no buyer-standing effect; delivery row never settles. |

See [findings-and-fixes.md](findings-and-fixes.md) for the severity-ranked findings with exact
file/symbol fixes.

## Evidence labels

- **source-verified** — read in this checkout (`src/farmbench/**`), with the call chain named.
- **runtime-probed** — executed here through `farmbench play --seed 1` (four short dispatcher
  probes; no test suite was run, per the operator constraint).
- **committed-artifact** — a committed doc/artifact (`lat.md/**`, `docs/**`).
- **not-run** — a full 365-day scored season was not executed; the operator forbids test/golden
  runs for compute reasons, so the year-level claims below rest on source-verified call chains.
