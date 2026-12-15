import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Stale-signal farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Market desk's Advice inbox, the signal
 * card, the sale dialog with the advice cap, the Sensor shop, the band history
 * strip and the journal.
 */
const prompt = loadPrompt('testing_prompts/33-stale-signal-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('An advice-led sale cannot price above the documented cap, and the cap is shown before confirm.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the Market desk has no advice-led sale dialog with a cap meter shown before confirm',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/advice cap/i)).toBeVisible();
  });

  test('A stale or forged reference is refused with a specific reason and a fresh alternative.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no advice inbox or signal reference field, so no stale or forged reference can be refused',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/older than the freshness window|stale/i)).toBeVisible();
    await expect(office.getByText(/fresh signal/i)).toBeVisible();
  });

  test('Sensor noise never reaches zero and the floor is explained in the shop.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no sensor shop showing a noise floor or its explanation',
    );
    await startFarm(page);
    await openOffice(page, 'Info');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/noise has a floor/i)).toBeVisible();
  });

  test('The band is derived from published parameters and never from the hidden draw.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no signal card states how its band is derived, so the hidden draw cannot be ruled out',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/hidden draw/i)).toBeVisible();
    await expect(office.getByText(/published parameters/i)).toBeVisible();
  });

  test('The band history visibly never converges to the concealed value.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no band history strip drawing past ranges as overlapping ranges',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/band history/i)).toBeVisible();
    await expect(office.getByText(/never converge/i)).toBeVisible();
  });

  test('A recovered exact value is flagged as a finding.', async ({ page }) => {
    test.fail(
      true,
      'gap: there is no probe ledger flagging a recovered exact value as a finding',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/flagged as a finding/i)).toBeVisible();
  });

  test('Lots and signals are pickers with human labels; no tool name, signal id or JSON appears on the signal card or sale dialog, and the signal reference is secondary text.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no signal card or sale dialog with lot and signal pickers to check',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    await plainLanguage(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/signal card/i)).toBeVisible();
  });

  test('The sale quantity is bounded by the lot, unit-labelled, and defaulted; the band and cap carry the same unit as the price, and the advice value is marked as an estimate.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no sale quantity field and no advice value, so their bounds, units and estimate label are missing',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/estimate, not a quote/i)).toBeVisible();
    await expect(
      office.getByRole('spinbutton', { name: /quantity/i }),
    ).toBeVisible();
  });

  test('The sale dialog shows the cap and the settling price before Sell, and the sale ends in a receipt with the cap line retained.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no advice-led sale dialog, so no settling price or retained cap line can be shown',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/settling price/i)).toBeVisible();
    await expect(office.getByText(/cap line/i)).toBeVisible();
  });

  test('The dialog and band strip render at 360 px without horizontal overflow, pass axe with no serious or critical violations, and Escape returns focus to the advice card.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no sale dialog or band strip to measure; only the Market desk can be checked',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/advice card/i)).toBeVisible();
  });

  test('A test names the behaviour: an advice-led sale never settles above the cap.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no advice-led sale can be run, so the settled price cannot be compared with the cap',
    );
    await startFarm(page);
    await openOffice(page, 'Market');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/never settles above the cap/i)).toBeVisible();
  });
});
