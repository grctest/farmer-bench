# Stage 4 — Future-store probe

Is a store newer than `MIGRATIONS`' latest version rejected rather than silently accepted?

**What works (`source-verified`).** `src/farmbench/persistence/run-store.ts#migrate` (`:809-815`) throws `RangeError('run store schema … is newer than supported schema …')` when `version > latestVersion`; `assertCurrentSchema` (`:846-859`) throws the same for future versions and additionally rejects legacy versions on read-only handles (`:854-858`). `openRunStore` calls one of them before returning a handle (`:299-304`). `tests/unit/persistence/run-store.test.ts` source-specifies future rejection and read-only refusal (`committed-artifact`).

**What is broken/missing.** No probe was run in this environment (`bun` unavailable; Node 26 only), so this stage is `source-verified`/`committed-artifact`, not `runtime-probed`.

**Fix.** None required on the normal open path; see F4 for the mid-session re-assert gap.
