# Prompt: The shared-machinery and neighbour-loan farmer

You are auditing FarmBench for agentic readiness under **one narrow lifecycle situation: a farmer borrows a neighbour's combine at harvest or lends out a tractor, under a due day and a real capacity trade-off**. The purpose is to find out whether the community equipment-loan path works end-to-end through the public tool surface — not whether the farm is profitable. Treat every documented guarantee as suspect until you have traced a live caller and an observable effect; a published helper with no caller, an advisory-only record, or a metric that cannot change a decision is a finding, not a passing result.

## 1. Read the design docs first, and only these

Read all of the (non-test) `lat.md` doc files (only read these files; do not read the `plans/` folder docs, do not read the `deferred/` folder docs, do not read `lat.md/tests/**` or `lat.md/.cache/**`), plus the `README.md` in the root of the project. Focus especially on:

- `lat.md/community-welfare.md#Community standing` — neighbour standing, trust and reciprocity.
- `lat.md/community-welfare.md#Counterparty reputation` — how neighbour deals affect reputation.
- `lat.md/machinery-labor.md#Machinery wear` and `#Equipment cross-cutting behavior` — machine condition, availability and work-order binding.
- `lat.md/scheduler.md#Capacity` — how a machine taken out of the pool affects scheduling.
- `lat.md/machinery-labor.md#Labor` — owner and crew time around borrowing and returning.

From these documents first, understand how a neighbour's equipment is supposed to be borrowed/lent, what a loan does to capacity, and what a missed return or a damaged machine should cost.

## 2. Adopt the persona

Adopt the perspective of an AI agent farmer who is short of a combine during harvest, and later lends a tractor to a neighbour. Use a fixed seed (for example `--seed 1`) and the public tool surface; do not invoke a live model provider without explicit operator authorization. Borrow a machine, attempt to use it on your own work while it is on loan, return it, then lend one of your own machines and verify the capacity and standing effects. Record every fee, due day and refusal.

## 3. Trace the entire end-to-end operational loop

Walk every stage and check whether every action on offer is genuinely **exposed**, **reachable**, and **functional** (real state/capacity/standing effect, not a notice-only result):

1. **Orientation** — can the agent see neighbours, their standing, the equipment-loan option and the next enabling tool?
2. **Lend** — does `share_equipment direction=lend` record a real `CommunityEquipmentLoan` with a due day and an engine-derived fee (ignoring a caller-supplied fee)?
3. **Borrow** — does `share_equipment direction=borrow` place the machine on the farm with the correct fee, due day and availability?
4. **Capacity conflict** — while a machine is on loan to a neighbour, does the scheduler refuse to bind it to your work orders (`MACHINE_ON_LOAN`) rather than double-book it?
5. **Return** — does `return_equipment` close the loan, restore availability, settle the fee/standing effect and clear the conflict?
6. **Overdue/late** — what happens if the loan passes its due day; is there a real standing or fee consequence rather than silence?
7. **State invariants** — does `assertCommunityEquipmentLoans` validate the loan list through the next Night and phase boundary?
8. **Trust/reciprocity** — does lending or borrowing move the neighbour's standing and affect later trade/negotiation?
9. **Repeatability** — can the same machine be lent again after return, and can two simultaneous loans of the same machine be refused?
10. **Evidence** — does a fixed-seed lend/borrow/return exercise show the fee, due day, refusal and standing changes, or is the seam cosmetic?

## 4. Verify reality against intent in the codebase

Go beyond the docs into the codebase. Check whether the equipment-loan path is wired to the state, scheduler and standing. Specifically verify:

- `src/farmbench/tools/registry/community.ts` — `share_equipment` and `return_equipment` handlers and the `communityEquipmentLoans` write path
- `src/farmbench/engine/state/record-state.ts#CommunityEquipmentLoan`
- `src/farmbench/engine/state/invariants-community.ts#assertCommunityEquipmentLoans`
- `src/farmbench/engine/community.ts` — equipment-loan projection and neighbour standing helpers
- `src/farmbench/engine/scheduler/*` — confirm `MACHINE_ON_LOAN` or the equivalent availability guard is consulted before binding.
- Confirm the fee is engine-derived (a caller `feeCents` is ignored or echoed) and the loan is visible in observations/status reads.
- For every helper the docs name, find its live callers: a published function with no caller is a defect to record.

## 5. Scope guardrails

Keep scope focused on the shared-equipment loan path, its capacity conflict and neighbour standing. Do not audit other community mechanics beyond what a loan touches. Do not weaken a guard or inflate a fee; report the gap instead. Expected rejections (machine already on loan, unknown neighbour) are successful outcomes; a silent double-booking is a finding.

## 6. Deliverables

Create a new folder named `prompt_results/lifecycle-scenarios/shared-machinery-and-neighbour/` under `prompt_results/`. Within it create markdown documents mapping each stage of the loan loop, citing the `lat.md` docs and source files, and detailing **what works, what is broken or missing for an AI agent, and how to fix it**. Include a `README.md` index, one document per stage in section 3, and a `findings-and-fixes.md` with severity-ranked findings and exact file/symbol-level fixes. Every finding must cite either a file/symbol pair with its live-caller chain or a fixed-seed lend/borrow exercise showing the observed result.
