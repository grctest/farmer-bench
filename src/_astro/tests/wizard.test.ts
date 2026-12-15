import { describe, expect, test } from 'bun:test';
import { initialWizard, wizardReducer } from '../src/game/wizard.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#wizard]]
describe('wizard model', () => {
  test('advances through steps and lands on preview', () => {
    let state = initialWizard(2);
    expect(state).toEqual({ step: 0, stage: 'step', stepCount: 2 });
    state = wizardReducer(state, 'next');
    expect(state.step).toBe(1);
    state = wizardReducer(state, 'next');
    expect(state.stage).toBe('preview');
    state = wizardReducer(state, 'next');
    expect(state.stage).toBe('preview');
  });

  test('back walks from preview to the last step, then earlier steps', () => {
    let state = wizardReducer(initialWizard(3), 'next');
    state = wizardReducer(state, 'next');
    state = wizardReducer(state, 'next');
    expect(state.stage).toBe('preview');
    state = wizardReducer(state, 'back');
    expect(state.stage).toBe('step');
    expect(state.step).toBe(2);
    state = wizardReducer(state, 'back');
    expect(state.step).toBe(1);
    state = wizardReducer(state, 'back');
    state = wizardReducer(state, 'back');
    expect(state.step).toBe(0);
  });

  test('confirm only moves from preview to receipt', () => {
    const step = initialWizard(1);
    expect(wizardReducer(step, 'confirm')).toEqual(step);
    const preview = wizardReducer(step, 'next');
    expect(wizardReducer(preview, 'confirm').stage).toBe('receipt');
  });

  test('restart returns to the first step', () => {
    const preview = wizardReducer(initialWizard(2), 'next');
    const receipt = wizardReducer(preview, 'confirm');
    expect(wizardReducer(receipt, 'restart')).toEqual(initialWizard(2));
  });
});
