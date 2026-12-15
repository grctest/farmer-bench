// @lat: [[operator-dashboard#Web client#Game logic#Wizard state]]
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
  if (event === 'restart') return initialWizard(state.stepCount);
  if (event === 'confirm') {
    return state.stage === 'preview' ? { ...state, stage: 'receipt' } : state;
  }
  if (event === 'back') {
    if (state.stage === 'preview') return { ...state, stage: 'step' };
    if (state.step > 0) return { ...state, step: state.step - 1 };
    return state;
  }
  if (state.stage !== 'step') return state;
  if (state.step < last) return { ...state, step: state.step + 1 };
  return { ...state, stage: 'preview' };
}
