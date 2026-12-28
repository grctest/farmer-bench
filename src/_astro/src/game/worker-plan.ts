import { asRecord } from './format';
import { fatigueBand } from './crew-plan';

// @lat: [[web-client#Web client#Game logic#Worker plan]]
export interface WorkerChoice {
  readonly id: string;
  readonly name: string;
  readonly role?: string;
  readonly skill?: number;
  readonly wageCentsPerHour: number;
  readonly fatigue: number;
  readonly flags: readonly string[];
  readonly hoursToday?: number;
  readonly shiftHours?: number;
  /** Multiple paid for hours above the published shift (engine chore band). */
  readonly overtimeMultiplier?: number;
  readonly specialty?: string | null;
  readonly qualifiedOperations?: readonly string[];
  readonly ppeEligible?: boolean;
  readonly ppeFactor?: number;
  readonly ppeStocked?: boolean;
  readonly owner?: boolean;
}

export function workerChoices(workers: readonly unknown[]): WorkerChoice[] {
  return workers.map((raw, index) => {
    const record = asRecord(raw);
    const id =
      typeof record['workerId'] === 'string'
        ? record['workerId']
        : typeof record['id'] === 'string'
          ? record['id']
          : `worker-${index + 1}`;
    const flags: string[] = [];
    if (record['injured'] === true) flags.push('injured');
    if (record['ill'] === true) flags.push('ill');
    if (
      typeof record['timeOffDays'] === 'number' &&
      record['timeOffDays'] > 0
    ) {
      flags.push(`leave ${record['timeOffDays']}d`);
    }
    return {
      id,
      name: typeof record['name'] === 'string' ? record['name'] : id,
      ...(typeof record['role'] === 'string' ? { role: record['role'] } : {}),
      ...(typeof record['skill'] === 'number'
        ? { skill: record['skill'] }
        : {}),
      wageCentsPerHour:
        typeof record['wageCentsPerHour'] === 'number'
          ? record['wageCentsPerHour']
          : 0,
      fatigue: typeof record['fatigue'] === 'number' ? record['fatigue'] : 0,
      flags,
      ...(typeof record['hoursUsedToday'] === 'number'
        ? { hoursToday: record['hoursUsedToday'] }
        : {}),
      ...(typeof record['shiftHours'] === 'number'
        ? { shiftHours: record['shiftHours'] }
        : {}),
      ...(typeof record['overtimeMultiplier'] === 'number'
        ? { overtimeMultiplier: record['overtimeMultiplier'] }
        : {}),
      ...(record['specialty'] === null ||
      typeof record['specialty'] === 'string'
        ? { specialty: record['specialty'] as string | null }
        : {}),
      ...(Array.isArray(record['qualifiedOperations'])
        ? {
            qualifiedOperations: record['qualifiedOperations'].filter(
              (entry): entry is string => typeof entry === 'string',
            ),
          }
        : {}),
      ...(typeof record['ppeEligible'] === 'boolean'
        ? { ppeEligible: record['ppeEligible'] }
        : {}),
      ...(typeof record['ppeFactor'] === 'number'
        ? { ppeFactor: record['ppeFactor'] }
        : {}),
      ...(typeof record['ppeStocked'] === 'boolean'
        ? { ppeStocked: record['ppeStocked'] }
        : {}),
      ...(record['owner'] === true ? { owner: true } : {}),
    };
  });
}

export interface TaskWageEstimate {
  readonly baseCents: number;
  readonly overtime: boolean;
  /** Hours above the hand's shift, when the shift hours are published. */
  readonly overtimeHours?: number;
  /** The engine's overtime multiple, when it publishes one. */
  readonly overtimeMultiplier?: number;
  /** Extra pay the overtime band adds on top of baseCents. */
  readonly overtimeCents?: number;
  /** baseCents plus the overtime band, when the band could be priced. */
  readonly totalCents?: number;
  readonly warnings: readonly string[];
}

/** Base-wage estimate; the engine owns modifiers, caps and actual pay. */
export function taskWageEstimate(
  worker: WorkerChoice | undefined,
  hours: number,
): TaskWageEstimate {
  const baseCents = Math.round((worker?.wageCentsPerHour ?? 0) * hours);
  const shiftHours = worker?.shiftHours;
  const multiplier = worker?.overtimeMultiplier;
  const overtimeHours =
    shiftHours === undefined ? undefined : Math.max(0, hours - shiftHours);
  const overtimeCents =
    worker?.owner === true ||
    overtimeHours === undefined ||
    overtimeHours <= 0 ||
    multiplier === undefined
      ? undefined
      : Math.round(
          overtimeHours * (worker?.wageCentsPerHour ?? 0) * (multiplier - 1),
        );
  const warnings: string[] = [];
  if (hours > 8) warnings.push('overtime may apply above 8 hours');
  if (worker !== undefined && worker.fatigue >= 70) {
    warnings.push(
      `fatigued (${fatigueBand(worker.fatigue)}: Tired at 50%, Overloaded at 80%): hours may be capped or refused`,
    );
  }
  if (worker !== undefined && worker.flags.length > 0) {
    warnings.push(`${worker.flags.join(', ')}: check availability`);
  }
  if (
    worker?.hoursToday !== undefined &&
    shiftHours !== undefined &&
    worker.hoursToday + hours > shiftHours
  ) {
    warnings.push(
      `planned ${Math.round((worker.hoursToday + hours) * 10) / 10} h today, above the ${shiftHours} h shift`,
    );
  }
  if (worker?.owner === true && hours > 8) {
    warnings.push('owner overtime is tracked but not paid');
  }
  return {
    baseCents,
    overtime: hours > 8,
    ...(overtimeHours === undefined ? {} : { overtimeHours }),
    ...(overtimeCents === undefined
      ? {}
      : {
          overtimeMultiplier: multiplier,
          overtimeCents,
          totalCents: baseCents + overtimeCents,
        }),
    warnings,
  };
}

/**
 * Skill a worker is missing for a chore, when the engine publishes a minimum.
 * Undefined means qualified (or no published minimum), never "assume fine".
 */
export function skillShortfall(
  worker: unknown,
  minSkill: number | undefined,
): number | undefined {
  if (minSkill === undefined) return undefined;
  const skill = asRecord(worker)['skill'];
  if (typeof skill !== 'number' || !Number.isFinite(skill)) return undefined;
  if (skill >= minSkill) return undefined;
  return Math.round((minSkill - skill) * 100) / 100;
}

/**
 * Fatigue after a chore, mirroring the engine's hours gain: a short chore
 * below the eight-hour threshold never fatigues a hand.
 */
export function fatigueAfterHours(fatigue: number, hours: number): number {
  const gain = 5 * Math.max(0, hours - 8);
  return Math.max(0, Math.min(100, Math.round(fatigue + gain)));
}

/** The rested alternatives the planner could switch to instead of the picked worker. */
export function alternativeWorkers(
  workers: readonly WorkerChoice[],
  chosenId: string | undefined,
  limit = 3,
): WorkerChoice[] {
  return [...workers]
    .filter((worker) => worker.id !== chosenId)
    .sort((left, right) => left.fatigue - right.fatigue)
    .slice(0, limit);
}
