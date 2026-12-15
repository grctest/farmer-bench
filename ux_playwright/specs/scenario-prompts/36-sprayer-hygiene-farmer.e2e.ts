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
 *
 * Analysis (Partially supported): the Sprayer care card already reads tank
 * residue, stored product with efficacy, pollinator notices, rinsate records
 * with detection risk, contamination and boom spills, but there is no
 * changeover wizard, no pass/advisory/block label sheet, no apiary-distance
 * panel, and the illegal disposal path is offered as an equal choice.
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
    const preflight = office.getByRole('region', { name: 'Label pre-flight' });
    if (await preflight.isVisible().catch(() => false)) {
      // The pre-flight is a key/value list for the first field only.
      await expect(preflight.getByText('Crop stage')).toBeVisible();
      await expect(preflight.getByText('Product')).toBeVisible();
    }
    test.fail(
      true,
      'gap: the label pre-flight lists values and block reasons, but no row carries a pass/advisory/block verdict, there is no crop, wind or rate row, and it covers the first field only (protocol.ts:3992) - so an advisory cut is never shown',
    );
    const sheet = office.getByRole('region', { name: 'Label check sheet' });
    await expect(sheet).toBeVisible();
    for (const row of ['Crop', 'Stage', 'Rate', 'Buffer', 'Wind', 'REI', 'PHI']) {
      await expect(sheet.getByText(row)).toBeVisible();
    }
    await expect(sheet.getByText(/^Pass$/).first()).toBeVisible();
    await expect(sheet.getByText(/^Advisory$/).first()).toBeVisible();
    await expect(sheet.getByText(/^Block$/).first()).toBeVisible();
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
    const override = office.getByRole('region', { name: 'Unclean override' });
    await expect(override).toBeVisible();
    await expect(override.getByText(/contaminat/i)).toBeVisible();
    await expect(
      override.getByRole('button', { name: /override/i }),
    ).not.toHaveAttribute('aria-pressed', 'true');
  });

  test('Pollinator notices show validity and cannot cover a bloom spray after expiry.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Sprayer care').first()).toBeVisible();
    const notices = office.getByRole('region', { name: 'Pollinator notices' });
    if (await notices.isVisible().catch(() => false)) {
      // Validity is shown as days left or an expired badge.
      await expect(
        notices.getByText(/days left|Expired - notify again|No apiary notice/).first(),
      ).toBeVisible();
    }
    test.fail(
      true,
      'gap: notices show days left or "Expired - notify again", but nothing shows an expired notice excluded from bloom-spray coverage, and there is no apiary-distance panel',
    );
    await expect(office.getByText(/cannot cover/i).first()).toBeVisible();
    await expect(
      office.getByRole('region', { name: 'Apiary distances' }),
    ).toBeVisible();
  });

  test('Rinsate disposal clearly separates the legal paid path from the illegal one and keeps pending records.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Sprayer care').first()).toBeVisible();
    const drawer = office.getByRole('region', { name: 'Rinsate disposal' });
    if (await drawer.isVisible().catch(() => false)) {
      await drawer.getByText(/Rinsate drawer/).click();
      // Both paths and their prices are stated today...
      await expect(drawer.getByText(/Legal disposal costs/)).toBeVisible();
      await expect(drawer.getByText(/Illegal dump/)).toBeVisible();
      await expect(drawer.getByText(/detection/i)).toBeVisible();
    }
    test.fail(
      true,
      'gap: the drawer separates the legal cost from the illegal fine and detection risk, but the illegal dump is an equal-weight destructive button with no second acknowledgement, and there is no pending record that stays visible until the legal disposal is paid',
    );
    const pending = office.getByRole('region', { name: 'Pending disposal' });
    await expect(pending).toBeVisible();
    await expect(pending.getByText(/pending/i)).toBeVisible();
    await expect(pending.getByText(/not disposed/i)).toBeVisible();
  });

  test('Stored product shows quantity, shelf life and efficacy, and never pretends to be purchased inventory when it is not.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Equipment');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Sprayer care').first()).toBeVisible();
    const stored = office.getByRole('region', { name: 'Stored pesticide' });
    if (await stored.isVisible().catch(() => false)) {
      // Quantity, expiry and efficacy are published per stored product.
      await expect(stored.getByText(/expir/i).first()).toBeVisible();
      await expect(stored.getByText(/efficacy/i).first()).toBeVisible();
    }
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
      'gap: the Equipment desk and sprayer card print raw record ids in the open (mono machine ids in the fleet and sprayer rows), with no disclosure',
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
      'gap: no rate or litres input is rendered on the card - the label rate is a readout only, so nothing is bounded, unit-labelled or defaulted, and an out-of-range entry has nothing to explain itself against',
    );
    const rate = office.getByRole('spinbutton', { name: /^Rate/ });
    await expect(rate).toBeVisible();
    await expect(rate).toHaveAttribute('min');
    await expect(rate).toHaveAttribute('max');
    await expect(office.getByText(/L\/ac/).first()).toBeVisible();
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
      'gap: no spray choice carries residue, notice validity and REI/PHI beside it, and no estimate marker distinguishes efficacy from a settled ticket line - REI/PHI do not even appear on the card',
    );
    const beside = office.getByRole('region', { name: 'Context beside choice' });
    await expect(beside).toBeVisible();
    await expect(beside.getByText(/residue/i)).toBeVisible();
    await expect(beside.getByText(/notice/i)).toBeVisible();
    await expect(beside.getByText(/REI/)).toBeVisible();
    await expect(beside.getByText(/PHI/)).toBeVisible();
    await expect(beside.getByText(/\(estimate\)/i)).toBeVisible();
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
      'gap: no spray receipt exists and nothing gates confirm on an unpaid cleanout for incompatible residue - the card shows a changeover-required badge and the clean cost, but the two are not joined to a spray',
    );
    const receipt = office.getByRole('region', { name: 'Spray receipt' });
    await expect(receipt).toBeVisible();
    await expect(receipt.getByText(/incompatible residue/i)).toBeVisible();
    await expect(receipt.getByText(/cleanout/i)).toBeVisible();
    await expect(receipt.getByText(/settled|estimate/i).first()).toBeVisible();
    await expect(
      receipt.getByRole('button', { name: /spray another field/i }),
    ).toBeVisible();
  });
});
