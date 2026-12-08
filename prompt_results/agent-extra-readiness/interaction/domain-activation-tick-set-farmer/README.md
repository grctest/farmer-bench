# Domain-activation tick-set farmer

Audit of one narrow slice of FarmBench: adding an enterprise grows the active
domain set but never changes the tick-system set, across a 365-day season.

- Prompt: `prompts/extra-prompts/interaction/01-domain-activation-tick-set-farmer.md`
- Source: `src/farmbench`; design docs: non-test `lat.md/*.md`, root `README.md`, `CHANGELOG.md`
- Fixed setup: seed 42, current ruleset (`realism_v1`), opening `standard diversified farm`, horizon 365 days
- Runtime: **not re-probed** (no dispatcher probe authorized; no `bun test`, no model provider, no lat CLI)

## Overall verdict

**Partially functional -> Partially functional (unchanged).** The central contract holds: `activeDomains` is derived
from live state and grows when enterprises are added, the tick-system set is
built from catalog options rather than active domains, and `assertSameSystemSet`
is enforced on the live tick path. The capability-validation gate, however, is a
tautology: `enabled` and `present` in `domainCapabilityMap` are computed from the
same state predicates, so `assertDomainCapabilities` can never reject a
misconfigured domain. The active-domain observation is real; the capability
report is largely cosmetic.

Enhancement pass: confirmed 4, corrected 1 (F01-4 scope), invalidated 0, new 0.

## Technical vs economic result

- Technical: domain set growth and tick-set invariance are source-verified and live.
  Capability enforcement is not effective.
- Economic: the lens is structural, not profitability. No economic claim is made
  beyond the fact that activation tools (`buy_livestock`, `manage_bees`,
  `buy_machine`) are real state-mutating tools, not notice-only stubs.

## Stage index

| Stage | Document | Verdict |
| --- | --- | --- |
| 1 Orientation | `stage-1-orientation.md` | Functional (domains visible) |
| 2 Domain derivation | `stage-2-domain-derivation.md` | Functional |
| 3 Capability validation | `stage-3-capability-validation.md` | Not effective (tautological gate) |
| 4 Enterprise addition | `stage-4-enterprise-addition.md` | Functional |
| 5 System-set construction | `stage-5-system-set-construction.md` | Functional |
| 6 Tick-set assertion | `stage-6-tick-set-assertion.md` | Functional |
| 7 Comparability | `stage-7-comparability.md` | Functional by construction (not re-probed) |
| 8 Evidence and settlement | `stage-8-evidence-settlement.md` | Partially functional |

Findings: `findings-and-fixes.md` (0 Critical, 0 High, 1 Medium, 4 Low).
Verification: `verification.md`.
