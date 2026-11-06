/** Implements workforce actions such as hiring, assignment, training, and dismissal. */
import type { WorkerState } from './labor.ts';

/** Adds a worker to the farm workforce with the requested terms. */
export function hireWorker(
  workers: readonly WorkerState[],
  worker: WorkerState,
): readonly WorkerState[] {
  return [...workers, worker];
}

/** Updates a worker?s scheduled availability for farm tasks. */
export function setWorkerSchedule(
  workers: readonly WorkerState[],
  workerId: string,
  shiftHours: number,
): readonly WorkerState[] {
  return workers.map((worker) =>
    worker.id === workerId ? { ...worker, shiftHours } : worker,
  );
}

/** Estimates the likelihood that a worker will resign under current conditions. */
export function resignationRisk(fatigue: number, payLate: boolean): number {
  const base = fatigue / 100;
  return payLate ? Math.min(1, base + 0.25) : base;
}
