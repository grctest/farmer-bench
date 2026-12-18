# Gate 2 — Reachable

**Verdict: Pass** [source-verified]. No runtime probe.

| Check | Current source reality | Symbol | Class |
|---|---|---|---|
| `availableToolsForState` phase/domain gates | Filters by `toolsForPhase`, `isAgentAdmitted`, `available(state)`, `prerequisite` domain, external-labor flag | `tools/registry.ts#availableToolsForState:1054–1088` | source-verified |
| Active-domain/opening prerequisites | Fresh farm with no hands gets `crewHint → hire_worker`; hire is `available: externalLaborAllowed`; delegation tools hidden until first hire | `observe.ts:4378–4379`; `labor.ts:318`; `delegation.ts` registry availability | source-verified |
| Capacity prerequisites | `capacityResourcesForState` derives crew from employed hands; an owner can hire into capacity | `scheduler/capacity.ts#capacityResourcesForState:343–397` | source-verified |
| Cash / enabling tools | Hire, train, soil test and payroll all preflight cash and name `borrow_operating_line` on `INSUFFICIENT_FUNDS`; no caller-forged wage/capacity | `labor.ts:612–621`; `labor-training.ts:54–63`; `field-work.ts:1232–1242` | source-verified |
| Certification gates | Earned through paid exam; cannot be declared at hire | `labor.ts:499–513`; `workforce.ts#attemptCertification` | source-verified |

See [stage-01](stage-01-identity-and-hire.md), [stage-03](stage-03-skills-certifications-training.md), [stage-04](stage-04-ramp-capacity-fatigue.md). No finding at this gate.
