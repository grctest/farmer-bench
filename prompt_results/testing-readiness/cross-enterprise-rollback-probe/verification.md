# Verification - cross-enterprise rollback probe

## Runtime probes

Fixed seed `1`, local play CLI, no provider, no test suite.

```sh
bun src/farmbench/cli.ts play --seed 1 --max-tool-names 1 --script /tmp/opencode/probe54.txt
```

`/tmp/opencode/probe54.txt`:

```
brief
call [{"name":"borrow_operating_line","args":{"amountCents":100000},"callId":"call-a"},{"name":"plant_field","args":{},"callId":"call-b"}]
brief
call [{"name":"borrow_operating_line","args":{"amountCents":100000},"callId":"call-a2"}]
brief
quit
```

Observed: cash/debt `10,000,000c/0c` -> `10,100,000c/100,000c` after a batch
whose second call was `VALIDATION_ERROR` -> `10,200,000c/200,000c` after a
fresh-key retry of the first call. The failed batch left the first call's
effects committed.

## Source checks

- `invokeBatch` snapshots at 1799 and never restores (1766-1858).
- `restoreSessionMutable` has no production caller (only
  `tests/unit/zz-todo-v3-contracts.test.ts:255`).
- Handler results are invariant-checked before adoption (1620-1639).
- `lat.md/tools.md` and `lat.md/runner-internals.md` disagree on batch semantics.

## Not re-probed

- A genuinely cross-enterprise mint (inventory lot in one enterprise consumed by
  another) - the finance mint demonstrates the same batch boundary and is
  cheaper.
- Grid-map rollback - there is no rollback path to drive, and the snapshot
  seam audit is source-verified.
- `bun test` and any benchmark/check chain were not run.
