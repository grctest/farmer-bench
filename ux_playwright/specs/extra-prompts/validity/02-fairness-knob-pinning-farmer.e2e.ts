import type { Locator, Page } from '@playwright/test';
import {
  expect,
  sharedChecks,
  startFarm,
  test,
} from '../../../support/fixtures.ts';
import { openOffice } from '../../../support/flows.ts';
import { loadPrompt } from '../../../support/prompts.ts';
import { axeClean, noOverflow360 } from '../../../support/probes.ts';

/**
 * Fairness-knob pinning - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Integrity desk's Fairness card, the run
 * report's Fairness evidence section, and the fairness gate row on the release
 * panel.
 *
 * Analysis (Partially supported): the engine has a real fairness record -
 * eleven fields per model, five of them run knobs, evaluated for cross-model
 * equality, non-null pinning, seed-set commitment and recomputed
 * inspection/stance - and the release panel shows a V1 row with an honest
 * not-published reason; but no fairness card, knob inventory, coverage count,
 * pinned value, evidence record or probe exists in the dashboard.
 *
 * Results (prompt_results/agent-extra-readiness/validity/fairness-knob-pinning):
 * partially ready; findings 3 high, 4 medium, 2 low - V1 fairness evidence is
 * entirely hand-authored (FK-01), the model list is not bound to the season
 * (FK-02), the seed-set commitment is single-seed (FK-03), dropping a
 * conditional section removes the check instead of failing (FK-05), and
 * horizon, execution path and catalog are observing knobs with no fairness
 * field (FK-07).
 */
const prompt = loadPrompt('extra-prompts/validity/02-fairness-knob-pinning-farmer.md');

/** Open the Integrity desk, the evidence view the Guided Farm offers. */
async function integrityDesk(page: Page): Promise<Locator> {
  await startFarm(page);
  await openOffice(page, 'Integrity');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(office.getByRole('heading', { name: 'Boundary verdicts' })).toBeVisible();
  await expect(office.getByRole('button', { name: /^Try it/ })).toBeVisible();
  return office;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The coverage table lists every observing knob with its exact pinned value or an honest unavailable state.', async ({
    page,
  }) => {
    const office = await integrityDesk(page);
    await expect(office.getByText('Enterprise coverage')).toBeVisible();
    test.fail(
      true,
      'gap: FK-01 and FK-07 - there is no fairness coverage table: no observation knobs, pinned values or unavailable rows are published on the Integrity desk, no route projects FairnessModelEvidence, and horizon, execution path and catalog have no fairness field at all',
    );
    await expect(office.getByRole('columnheader', { name: /pinned value/i })).toBeVisible();
  });

  test('An unpinned knob visibly blocks publication and the denial names the missing section.', async ({
    page,
  }) => {
    const office = await integrityDesk(page);
    await expect(office.getByText('Boundary verdicts')).toBeVisible();
    await expect(office.getByText('not published').first()).toBeVisible();
    test.fail(
      true,
      'gap: FK-06 and stage 6 - no unpinned-knob state and no publication attempt exist, so nothing can be blocked or named in a denial; stance separability is optional and passes when absent',
    );
    await expect(office.getByText(/unpinned/).first()).toBeVisible();
  });

  test('An advisory fairness record is labelled as advisory and never rendered as a passing gate.', async ({
    page,
  }) => {
    const office = await integrityDesk(page);
    await expect(office.getByText(/never shown as a pass/)).toBeVisible();
    test.fail(
      true,
      'gap: FK-01 - no fairness record of any kind is shown - advisory or enforced - so its label cannot be read; the record is hand-authored and never collected from the season',
    );
    await expect(office.getByText(/advisory - does not gate/)).toBeVisible();
  });

  test('The labelled probe can be restored in one action and the restored state is visible.', async ({
    page,
  }) => {
    const office = await integrityDesk(page);
    await office.getByRole('button', { name: /^Try it/ }).click();
    const drawer = page.getByRole('dialog', { name: 'Try it - integrity probes' });
    await expect(drawer.getByText('Probe families', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: FK-05 and stage 6 - there is no fairness probe to drop a section, so no restore action and no restored-state display exist; dropping V11/V12 (and V10 on the scripts path) removes the check rather than failing',
    );
    await expect(office.getByRole('button', { name: /Restore/ })).toBeVisible();
  });

  test("No fairness value shown in the UI is computed by the UI; every value comes from the engine's evidence record.", async ({
    page,
  }) => {
    const office = await integrityDesk(page);
    await office.getByRole('button', { name: /^Try it/ }).click();
    const drawer = page.getByRole('dialog', { name: 'Try it - integrity probes' });
    await expect(
      drawer.getByText(/nothing is inferred from the farm state/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: FK-01 - no fairness values or evidence record are shown at all, so provenance cannot be displayed; every pinned hash is an operator assertion rather than a value computed from a run',
    );
    await expect(drawer.getByText(/evidence record/).first()).toBeVisible();
  });

  test('Knob rows lead with what the knob changes; knob ids live in the drawer, not the row label.', async ({
    page,
  }) => {
    const office = await integrityDesk(page);
    await expect(office.getByText('Chances to profit')).toBeVisible();
    test.fail(
      true,
      'gap: FK-07 - no knob inventory exists, so its row labels and drawer cannot be inspected, and several observing knobs have no pinned field',
    );
    await expect(office.getByRole('columnheader', { name: /changes/i })).toBeVisible();
  });

  test('The coverage summary is countable and lists every unpinned id, never just a percentage.', async ({
    page,
  }) => {
    const office = await integrityDesk(page);
    await expect(office.getByText('Chances to profit')).toBeVisible();
    await expect(
      office.getByText(/levers available|engine totals are not published/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: FK-01 and FK-02 - no fairness coverage summary exists: neither a pinned/unpinned count nor the unpinned ids, and the model list is not bound to the season so coverage could never be trusted as complete',
    );
    await expect(office.getByText(/\d+ observing knobs: \d+ pinned/)).toBeVisible();
  });

  test('An advisory record is labelled "advisory - does not gate" on every surface it appears.', async ({
    page,
  }) => {
    const office = await integrityDesk(page);
    await expect(office.getByText(/Advisory boundaries/)).toBeVisible();
    test.fail(
      true,
      'gap: FK-01 - only the boundary note is advisory; no fairness record appears on any surface, so it carries no advisory label',
    );
    await expect(office.getByText(/advisory - does not gate/)).toBeVisible();
  });

  test('The probe banner persists until restored, and one action restores the real state visibly.', async ({
    page,
  }) => {
    const office = await integrityDesk(page);
    await office.getByRole('button', { name: /^Try it/ }).click();
    const drawer = page.getByRole('dialog', { name: 'Try it - integrity probes' });
    await expect(drawer.getByText('Probe families', { exact: true })).toBeVisible();
    test.fail(
      true,
      'gap: no probe banner exists - the integrity drawer lists probe families but no active-probe state with a restore action',
    );
    await expect(drawer.getByText(/Test probe active/)).toBeVisible();
  });

  test('At 360 px no horizontal overflow, and axe is clean with the probe active and the denial shown.', async ({
    page,
  }) => {
    await integrityDesk(page);
    test.fail(
      true,
      'gap: no probe can be made active and no denial can be shown',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(page.getByText(/Test probe active/)).toBeVisible();
  });
});
