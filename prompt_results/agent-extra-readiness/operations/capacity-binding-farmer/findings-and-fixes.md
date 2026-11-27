# Findings and fixes — Capacity binding

Lens: every field order binds real slots or queues without spending seed early.

## Severity summary

| ID | Severity | Finding | Status |
|---|---|---|---|
| CB-01 | Medium | Machine slots use `Math.max(base.machines, serviceable.length)`, giving a phantom slot with the default base | Source-verified |
| CB-02 | Low | `schedulableCrewSlots` is a published helper with no live caller | Source-verified |
| CB-03 | Low | Capacity pressure returns code `OK` with `queuedReason` rather than `QUEUED` | Source-verified |
| CB-04 | Low | Stale claim: QUEUED orders do not spend seed early | Source-verified (claim corrected) |

## Detail

### CB-01 — Machine slots use `Math.max(base.machines, serviceable.length)`, giving a phantom slot with the default base (Medium; Source-verified)

**Evidence:**

- `src/farmbench/engine/scheduler/capacity.ts:66-70` — `DEFAULT_CAPACITY_RESOURCES = { crew:2, machines:1, trucks:1 }`.
- `capacity.ts:212-236` — serviceable fleet derived from real machines, but `machines: Math.max(base.machines, serviceable.length)`; trucks use `serviceableTrucks` with no floor.
- `lat.md/scheduler.md#Capacity` says the default is "a floor/fallback, never a phantom slot" and that slots follow the serviceable fleet.

**Impact:**

- A farm with no delivered or serviceable machines still advertises one machine slot, so activation can bind work that cannot physically run.

**Fix:**

- Track whether a catalog/state was supplied: use the floor only as a fallback when no state is available, and derive `machines` strictly from the serviceable fleet otherwise (mirroring the truck rule).

### CB-02 — `schedulableCrewSlots` is a published helper with no live caller (Low; Source-verified)

**Evidence:**

- `src/farmbench/engine/scheduler/capacity.ts:478-496` exports `schedulableCrewSlots`.
- A repository-wide search in `src/` finds only the definition; live callers use `crewSlotsAfterReserves` (`capacity.ts:468-476`) instead.
- `lat.md/scheduler.md#Capacity` documents `schedulableCrewSlots` as a conversion helper.

**Impact:**

- A published helper with no caller invites drift between documented and live capacity math.

**Fix:**

- Remove the helper or route legacy callers through it; update the doc to point at `crewSlotsAfterReserves` as the live authority.

### CB-03 — Capacity pressure returns code `OK` with `queuedReason` rather than `QUEUED` (Low; Source-verified)

**Evidence:**

- `src/farmbench/tools/registry-work-orders.ts:2167-2181` — on capacity failure the order is queued but the envelope code is `"OK"` with `data.queuedReason`.
- `src/farmbench/tools/registry-work-order-activation.ts:1021-1040` — similar path returns `"OK"` with `queuedReason:"phase_capacity"`.

**Impact:**

- An agent can read the result as success without noticing the work is only queued, unless it inspects `workOrderStatus`.

**Fix:**

- Return the registered `QUEUED` code consistently and keep `queuedReason` for detail.

### CB-04 — Stale claim: QUEUED orders do not spend seed early (Low; Source-verified (claim corrected))

**Evidence:**

- Prompt section 4 suspected a QUEUED order spends seed before a slot exists.
- `src/farmbench/tools/registry-work-order-planting.ts:88-97` — `isBoundWorkOrder` requires `code === "OK"` and status `active` or `reserved`.
- `planting.ts:1245-1284` — inventory consumption and cash posting run only when `isBoundWorkOrder` is true; QUEUED is excluded.
- `planting.ts:1545-1574` — the zoned path applies the same gate.

**Impact:**

- The suspected early-seed seam is stale; queueing is seed-neutral, and the scheduler binds seed later.

**Fix:**

- Correct the audit premise and keep the bound-status gate covered by a regression test.

## Verification method

- **Source-verified**: direct reads of the cited `src/` symbols and their live-caller chains; line numbers refer to the current checkout.
- **Runtime-probed**: Node 26 native TypeScript stripping (`node --input-type=module`, with a `bun:sqlite` loader shim where the import graph required it). No live model provider was invoked; no fixed-seed `farmbench` dispatcher run was performed because `bun` is not on PATH in this environment.
- Probes used deterministic in-process inputs only; the seed is not a factor in these pure-function probes.
