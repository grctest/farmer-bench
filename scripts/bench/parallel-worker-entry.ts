/**
 * Worker entry for the H threaded Night-close runner (Agent H bench support).
 * Moved out of `engine/` by POST hardening so the architecture gate
 * (`node:`/`bun:`-free engine) holds; engine kernels are unchanged.
 * Receives one shard message, runs the pure kernel, posts back.
 * No RNG here beyond addressed args; no wall-clock; no state.
 */
import { parentPort } from 'node:worker_threads';
import {
  gridShardSum,
  herdShardSum,
} from '../../src/farmbench/engine/spatial/parallel/kernels.ts';

export interface GridShardMessage {
  readonly kind: 'grid';
  readonly key: string;
  readonly raster: Float32Array;
  readonly layers: number;
  readonly start: number;
  readonly end: number;
  /** Persistent-pool task id; echoed back when present (one-shot omits it). */
  readonly id?: number;
}

export interface HerdShardMessage {
  readonly kind: 'herd';
  readonly key: string;
  readonly weights: Float64Array;
  readonly start: number;
  readonly end: number;
  /** Persistent-pool task id; echoed back when present (one-shot omits it). */
  readonly id?: number;
}

export type ShardMessage = GridShardMessage | HerdShardMessage;

if (parentPort !== null) {
  parentPort.on('message', (msg: ShardMessage) => {
    if (msg.kind === 'grid') {
      const value = gridShardSum({
        raster: msg.raster,
        layers: msg.layers,
        start: msg.start,
        end: msg.end,
      });
      parentPort?.postMessage(
        msg.id === undefined
          ? { key: msg.key, value }
          : { id: msg.id, key: msg.key, value },
      );
    } else {
      const value = herdShardSum({
        weights: msg.weights,
        start: msg.start,
        end: msg.end,
      });
      parentPort?.postMessage(
        msg.id === undefined
          ? { key: msg.key, value }
          : { id: msg.id, key: msg.key, value },
      );
    }
  });
}
