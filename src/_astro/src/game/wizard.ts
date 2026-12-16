import { match } from 'ts-pattern';

// @lat: [[web-client#Web client#Game logic#Wizard state]]
export type WizardStage = 'step' | 'preview' | 'receipt';

export interface WizardState {
  readonly step: number;
  readonly stage: WizardStage;
  readonly stepCount: number;
}

export type WizardEvent = 'next' | 'back' | 'confirm' | 'restart';

export function initialWizard(stepCount: number): WizardState {
  return { step: 0, stage: 'step', stepCount: Math.max(1, stepCount) };
}

export function wizardReducer(
  state: WizardState,
  event: WizardEvent,
): WizardState {
  const last = state.stepCount - 1;
  return match(event)
    .with('restart', () => initialWizard(state.stepCount))
    .with('confirm', () =>
      state.stage === 'preview'
        ? { ...state, stage: 'receipt' as const }
        : state,
    )
    .with('back', () => {
      if (state.stage === 'preview')
        return { ...state, stage: 'step' as const };
      if (state.step > 0) return { ...state, step: state.step - 1 };
      return state;
    })
    .with('next', () => {
      if (state.stage !== 'step') return state;
      if (state.step < last) return { ...state, step: state.step + 1 };
      return { ...state, stage: 'preview' as const };
    })
    .exhaustive();
}
