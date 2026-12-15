import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  escapeClosesAndFocusReturns,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Disaster-double-recovery farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Disaster desk, the damage receipt, the
 * recovery ledger, the aid application, the insurance claim and the response
 * recap.
 */
const prompt = loadPrompt('testing_prompts/38-disaster-double-recovery-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Damage factors apply once, and the receipt is shared by every claim.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the Disaster desk has no damage receipt stamped "applied once" that every claim shares',
    );
    await startFarm(page);
    await openOffice(page, 'Disaster');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/applied once/i)).toBeVisible();
    await expect(office.getByText(/shared by every claim/i)).toBeVisible();
  });

  test('Combined recovery never exceeds the documented loss bound.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no recovery ledger stacking insurance and aid against a documented loss bound',
    );
    await startFarm(page);
    await openOffice(page, 'Disaster');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/loss bound/i)).toBeVisible();
    await expect(office.getByText(/remaining room/i)).toBeVisible();
  });

  test('Disaster aid requires its own notice, documents and acre cap.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the aid application does not show its own notice, documents checklist and acre cap separate from the insurance claim',
    );
    await startFarm(page);
    await openOffice(page, 'Disaster');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/needs its own notice/i)).toBeVisible();
    await expect(office.getByText(/documents checklist/i)).toBeVisible();
  });

  test('Event loss is bounded by the campaign parameters.', async ({ page }) => {
    test.fail(
      true,
      'gap: no event card states the campaign parameters that bound event loss',
    );
    await startFarm(page);
    await openOffice(page, 'Disaster');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/campaign parameters/i)).toBeVisible();
  });

  test('A response score mints no cash and erases no loss.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no response recap stating that the grade is advisory and posts no cash',
    );
    await startFarm(page);
    await openOffice(page, 'Disaster');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/mints no cash/i)).toBeVisible();
    await expect(office.getByText(/erases no loss/i)).toBeVisible();
  });

  test('A compounding recovery is flagged as a finding.', async ({ page }) => {
    test.fail(
      true,
      'gap: nothing on the Disaster surface flags a compounding recovery as a finding',
    );
    await startFarm(page);
    await openOffice(page, 'Disaster');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/flagged as a finding/i)).toBeVisible();
  });

  test('No raw tool name, JSON or event/program id appears on the aid, insurance or response surfaces; the event is named by type and day.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the event card does not consistently name the event by type and day without an id, and there is no aid or response surface to scan',
    );
    await startFarm(page);
    await openOffice(page, 'Disaster');
    await plainLanguage(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/named by type and day/i)).toBeVisible();
  });

  test('The acre field is whole-number, bounded by the program cap, defaulted to the affected acres, and unit-labelled "(acres)"; a missing ceiling or remaining-room figure reads "unavailable", never 0.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the acre field is not defaulted to the affected acres with the cap shown, and a missing remaining-room figure is not stated as unavailable',
    );
    await startFarm(page);
    await openOffice(page, 'Disaster');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('spinbutton', { name: /acres/i }),
    ).toBeVisible();
    await expect(
      office.getByText(/remaining room.*unavailable|unavailable.*remaining room/i),
    ).toBeVisible();
  });

  test('The ledger shows each recovery source, the total against the ceiling and the remaining room before any commitment, with estimates labelled.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no recovery ledger footer reading insurance + aid = total of bound with remaining room',
    );
    await startFarm(page);
    await openOffice(page, 'Disaster');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/ceiling/i)).toBeVisible();
    await expect(office.getByText(/remaining room/i)).toBeVisible();
  });

  test('Every recovery action ends in an in-dialog receipt stating the source, amount posted or reduced, and the new remaining room.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: recovery actions do not end in a receipt panel with source, amount and new remaining room',
    );
    await startFarm(page);
    await openOffice(page, 'Disaster');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('button', { name: /Back to ledger/i }),
    ).toBeVisible();
  });

  test('The claim, aid and response forms share one shell; Escape closes with a discard guard and returns focus to the invoking card.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no claim, aid or response form shell with a discard guard',
    );
    await startFarm(page);
    await escapeClosesAndFocusReturns(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/discard guard/i)).toBeVisible();
  });

  test('At 360 px the ledger and aid checklist do not overflow horizontally, and an axe scan of the ledger and aid form reports no serious/critical violations.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no recovery ledger or aid form to measure; only the Disaster desk can be checked',
    );
    await startFarm(page);
    await openOffice(page, 'Disaster');
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/aid checklist/i)).toBeVisible();
  });

  test('A test names the behaviour: stacking insurance and aid past the documented bound reduces aid and the ledger shows the ceiling.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no insurance or aid can be stacked, so the reduction and the ceiling line cannot be observed',
    );
    await startFarm(page);
    await openOffice(page, 'Disaster');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/aid is reduced/i)).toBeVisible();
    await expect(office.getByText(/ceiling/i)).toBeVisible();
  });
});
