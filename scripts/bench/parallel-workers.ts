/**
 * Threaded Night-close runner (Agent H bench support, POST-hardened).
 *
 * Lives in `scripts/bench/` — not `engine/` — so the architecture gate
 * (engine free of `node:`/`bun:` imports) holds. Semantics are identical to
 * the pre-POST engine `nightCloseParallel`: `workers = 0` → sync fallback,
 * `workers = 1` → inline sharded path, `workers >= 2` → one `Worker` per
 * shard with sorted-merge recombination (bit-identical across counts).
 */
import { Worker } from 'node:worker_threads';
import {
  type NightCloseInput,
  type NightCloseResult,
  nightCloseShardedInline,
  nightCloseSync,
  recombineNightClose,
} from '../../src/farmbench/engine/spatial/parallel/pool.ts';
import {
  planGridShards,
  planHerdShards,
} from '../../src/farmbench/engine/spatial/parallel/shards.ts';

export type { NightCloseInput, NightCloseResult };

/** Field id at. */
function fieldIdAt(input: NightCloseInput, i: number): string {
  return input.fieldIds?.[i] ?? `field-${i}`;
}

/**
 * Sharded Night-close. `workers = 0` → sync fallback (no threads).
 * `workers = 1` → inline (no threads). `workers >= 2` → worker threads.
 */
export async function nightCloseParallel(
  input: NightCloseInput,
  workers: number,
): Promise<NightCloseResult> {
  if (!Number.isSafeInteger(workers) || workers < 0 || workers > 64) {
    throw new RangeError('workers must be an integer in 0..64');
  }
  if (workers === 0) return nightCloseSync(input);
  if (workers === 1) return nightCloseShardedInline(input);

  const partials: { readonly key: string; readonly value: number }[] = [];
  const herdId = input.herdId ?? 'herd-0';
  const tasks: (() => Promise<void>)[] = [];

  input.rasters.forEach((raster, fi) => {
    const fieldId = fieldIdAt(input, fi);
    for (const shard of planGridShards(fieldId, raster.length, workers)) {
      const msg = {
        kind: 'grid' as const,
        key: shard.key,
        raster: raster.slice(shard.startCell, shard.endCell),
        layers: input.layers,
        start: 0,
        end: shard.endCell - shard.startCell,
      };
      tasks.push(async () => {
        partials.push({ key: shard.key, value: await runGridInWorker(msg) });
      });
    }
  });
  for (const shard of planHerdShards(herdId, input.herd.length, workers)) {
    const msg = {
      kind: 'herd' as const,
      key: shard.key,
      weights: input.herd.slice(shard.start, shard.end),
      start: 0,
      end: shard.end - shard.start,
    };
    tasks.push(async () => {
      partials.push({ key: shard.key, value: await runHerdInWorker(msg) });
    });
  }

  await runBounded(tasks, workers);
  return {
    value: recombineNightClose(input, partials),
    workers,
    fallback: false,
  };
}

/** Run bounded. */
async function runBounded(
  tasks: readonly (() => Promise<void>)[],
  limit: number,
): Promise<void> {
  let next = 0;
  const runners = Array.from(
    { length: Math.min(limit, tasks.length) },
    async () => {
      while (next < tasks.length) {
        const task = tasks[next];
        next += 1;
        await task?.();
      }
    },
  );
  await Promise.all(runners);
}

/** Run grid in worker. */
function runGridInWorker(msg: {
  readonly kind: 'grid';
  readonly key: string;
  readonly raster: Float32Array;
  readonly layers: number;
  readonly start: number;
  readonly end: number;
}): Promise<number> {
  return runInWorker(msg);
}

/** Run herd in worker. */
function runHerdInWorker(msg: {
  readonly kind: 'herd';
  readonly key: string;
  readonly weights: Float64Array;
  readonly start: number;
  readonly end: number;
}): Promise<number> {
  return runInWorker(msg);
}

/** Run in worker. */
function runInWorker(msg: unknown): Promise<number> {
  return new Promise((resolve, reject) => {
    let worker: Worker;
    try {
      worker = new Worker(
        new URL('./parallel-worker-entry.ts', import.meta.url),
      );
    } catch (error) {
      reject(error);
      return;
    }
    const done = (error?: unknown) => {
      void worker.terminate();
      if (error !== undefined) reject(error);
    };
    worker.once(
      'message',
      (reply: { readonly key: string; readonly value: number }) => {
        resolve(reply.value);
        done();
      },
    );
    worker.once('error', done);
    worker.postMessage(msg);
  });
}

/**
 * Persistent cross-tick worker pool (Phase 2 §H/H3, RFC 0002 shape).
 *
 * Per-tick spawn (`nightCloseParallel` with `workers >= 2`) already passes
 * the 500ms budget with >100x headroom, so this pool is an optimization
 * with a kill-switch, not a gate: `workers = 0` always takes the
 * single-threaded `nightCloseSync` fallback (bit-identical), `workers = 1`
 * takes the inline sharded path (no threads, bit-identical), and
 * `workers >= 2` reuses one `Worker` per slot across ticks instead of
 * spawning per shard per tick. Sorted-merge recombination is shared with
 * the one-shot path, so pool on/off hashes are identical.
 *
 * No GPU/wasm in V1 (CPU + chunking only, per realism/08 §5). Workers run
 * pure sums over posted buffers; no RNG inside workers (addressed draws
 * only, built by the caller).
 */
export class PersistentNightClosePool {
  private readonly workers: Worker[] = [];
  private readonly pending = new Map<
    number,
    {
      readonly resolve: (value: number) => void;
      readonly reject: (error: unknown) => void;
      readonly key: string;
    }
  >();
  private nextId = 1;
  private cursor = 0;
  private closed = false;
  readonly size: number;

  constructor(workers: number) {
    if (!Number.isSafeInteger(workers) || workers < 0 || workers > 64) {
      throw new RangeError('workers must be an integer in 0..64');
    }
    this.size = workers;
    if (workers >= 2) {
      for (let workerIndex = 0; workerIndex < workers; workerIndex += 1) {
        const worker = new Worker(
          new URL('./parallel-worker-entry.ts', import.meta.url),
        );
        worker.on(
          'message',
          (reply: {
            readonly id?: number;
            readonly key: string;
            readonly value: number;
          }) => {
            if (reply.id === undefined) return;
            const slot = this.pending.get(reply.id);
            if (slot === undefined) return;
            this.pending.delete(reply.id);
            slot.resolve(reply.value);
          },
        );
        worker.on('error', (error: unknown) => {
          for (const [, slot] of this.pending) slot.reject(error);
          this.pending.clear();
        });
        this.workers.push(worker);
      }
    }
  }

  /** Sharded Night-close through the persistent pool (or the fallback). */
  async run(input: NightCloseInput): Promise<NightCloseResult> {
    if (this.closed) throw new Error('pool is closed');
    if (this.size === 0) return nightCloseSync(input);
    if (this.size === 1) return nightCloseShardedInline(input);

    const herdId = input.herdId ?? 'herd-0';
    const tasks: {
      readonly key: string;
      readonly msg:
        | {
            readonly kind: 'grid';
            readonly key: string;
            readonly raster: Float32Array;
            readonly layers: number;
            readonly start: number;
            readonly end: number;
            readonly id: number;
          }
        | {
            readonly kind: 'herd';
            readonly key: string;
            readonly weights: Float64Array;
            readonly start: number;
            readonly end: number;
            readonly id: number;
          };
    }[] = [];
    input.rasters.forEach((raster, fi) => {
      const fieldId = fieldIdAt(input, fi);
      for (const shard of planGridShards(fieldId, raster.length, this.size)) {
        const id = this.nextId++;
        tasks.push({
          key: shard.key,
          msg: {
            kind: 'grid' as const,
            key: shard.key,
            raster: raster.slice(shard.startCell, shard.endCell),
            layers: input.layers,
            start: 0,
            end: shard.endCell - shard.startCell,
            id,
          },
        });
      }
    });
    for (const shard of planHerdShards(herdId, input.herd.length, this.size)) {
      const id = this.nextId++;
      tasks.push({
        key: shard.key,
        msg: {
          kind: 'herd' as const,
          key: shard.key,
          weights: input.herd.slice(shard.start, shard.end),
          start: 0,
          end: shard.end - shard.start,
          id,
        },
      });
    }

    const partials = await Promise.all(
      tasks.map((task) => this.dispatch(task.key, task.msg)),
    );
    return {
      value: recombineNightClose(
        input,
        tasks.map((task, taskIndex) => ({
          key: task.key,
          value: partials[taskIndex] ?? 0,
        })),
      ),
      workers: this.size,
      fallback: false,
    };
  }

  /** Terminates every pooled worker. Idempotent. */
  async close(): Promise<void> {
    if (this.closed) return;
    this.closed = true;
    for (const [, slot] of this.pending) {
      slot.reject(new Error('pool is closed'));
    }
    this.pending.clear();
    await Promise.all(this.workers.map((worker) => worker.terminate()));
  }

  /** Sends one shard message to the next pooled worker, awaiting its reply. */
  private dispatch(
    key: string,
    msg: { readonly id: number } & Record<string, unknown>,
  ): Promise<number> {
    if (this.workers.length === 0) throw new Error('pool has no workers');
    const worker = this.workers[this.cursor % this.workers.length];
    this.cursor += 1;
    return new Promise<number>((resolve, reject) => {
      this.pending.set(msg.id, { resolve, reject, key });
      worker?.postMessage(msg);
    });
  }
}
