import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { noEngineIds } from '../../support/probes.ts';

/**
 * Sprayer-hygiene farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): an Equipment desk with a Sprayer care card;
 * a Changeover wizard; a Rinsate drawer; a Pollinator-notice panel; a
 * Label-check sheet inside the spray dialog; an Application ticket;
 * suggestion cards ("Tank residue is incompatible with the next product -
 * clean first"); journal and inbox.
 */
const prompt = loadPrompt('scenario-prompts/36-sprayer-hygiene-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Every label check row shows pass, advisory or block with a plain-language reason before spraying.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Sprayer care').first()).toBeVisible();
    test.fail(
      true,
      'gap: the label pre-flight lists values and block reasons, but no row carries a pass/advisory/block verdict, so an advisory cut is never shown',
    );
    await expect(
      office.getByRole('region', { name: /^Label check sheet$/ }),
    ).toBeVisible();
  });

  test('The unclean override is never a default and states the contamination consequence.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Sprayer care').first()).toBeVisible();
    test.fail(
      true,
      'gap: there is no unclean override control at all - the card shows the cleanout cost, but nothing states the contamination an override would cause or requires a second confirm',
    );
    await expect(
      office.getByRole('region', { name: /^Unclean override$/ }),
    ).toBeVisible();
  });

  test('Pollinator notices show validity and cannot cover a bloom spray after expiry.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Sprayer care').first()).toBeVisible();
    test.fail(
      true,
      'gap: notices show days left or "Expired - notify again", but nothing shows an expired notice excluded from bloom-spray coverage',
    );
    const notices = office.getByRole('region', { name: 'Pollinator notices' });
    if (await notices.isVisible().catch(() => false)) {
      await expect(
        notices.getByText(/days left|Expired - notify again|No apiary notice/).first(),
      ).toBeVisible();
    }
    await expect(office.getByText(/cannot cover/i).first()).toBeVisible();
  });

  test('Rinsate disposal clearly separates the legal paid path from the illegal one and keeps pending records.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Sprayer care').first()).toBeVisible();
    test.fail(
      true,
      'gap: the rinsate drawer separates the legal cost from the illegal fine and detection risk, but there is no pending record that stays visible until the legal disposal is paid',
    );
    const drawer = office.getByRole('region', { name: 'Rinsate disposal' });
    if (await drawer.isVisible().catch(() => false)) {
      await drawer.getByText(/Rinsate drawer/).click();
      await expect(drawer.getByText(/Legal disposal costs/)).toBeVisible();
      await expect(drawer.getByText(/Illegal dump/)).toBeVisible();
    }
    await expect(
      office.getByRole('region', { name: /^Pending disposal$/ }),
    ).toBeVisible();
  });

  test('Stored product shows quantity, shelf life and efficacy, and never pretends to be purchased inventory when it is not.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Sprayer care').first()).toBeVisible();
    test.fail(
      true,
      'gap: stored product rows show quantity, expiry and efficacy, but the section never says these are storage records rather than purchased inventory',
    );
    await expect(office.getByText(/not purchased inventory/i).first()).toBeVisible();
  });

  test('No raw tool name, engine id or JSON appears on the sprayer card, wizard or ticket; the sprayer, field, product and apiary are named as the player knows them.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Sprayer care').first()).toBeVisible();
    test.fail(
      true,
      'gap: the Equipment desk prints raw record ids in the open (mono machine ids in the fleet and sprayer rows), with no disclosure',
    );
    await noEngineIds(page);
  });

  test('The rate and litres fields are bounded by the label range and the stock on hand, unit-labelled, and defaulted; an out-of-range entry explains itself at the field.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Sprayer care').first()).toBeVisible();
    test.fail(
      true,
      'gap: no rate or litres input is rendered on the card; the label rate is a readout only, so nothing is bounded, unit-labelled or defaulted',
    );
    await expect(
      office.getByRole('region', { name: /^Rate field$/ }),
    ).toBeVisible();
  });

  test('The tank residue, notice validity and REI/PHI sit beside each choice, and an estimated efficacy is visibly distinct from a settled ticket line.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Sprayer care').first()).toBeVisible();
    test.fail(
      true,
      'gap: no spray choice carries residue, notice validity and REI/PHI beside it, and no estimate marker distinguishes efficacy from a settled ticket line',
    );
    await expect(
      office.getByRole('region', { name: /^Context beside choice$/ }),
    ).toBeVisible();
  });

  test('A spray ends in an in-dialog receipt, and a test names it: a spray with incompatible residue cannot reach confirm until the cleanout is paid.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Sprayer care').first()).toBeVisible();
    test.fail(
      true,
      'gap: no spray receipt exists and nothing gates confirm on an unpaid cleanout for incompatible residue',
    );
    await expect(
      office.getByRole('region', { name: /^Spray receipt$/ }),
    ).toBeVisible();
  });
});
