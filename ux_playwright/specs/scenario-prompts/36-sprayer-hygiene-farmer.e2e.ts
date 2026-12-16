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
 *
 * Results (prompt_results/agent-readiness-v6/sprayer-hygiene-farmer):
 * partially ready; the hygiene surface is registered and mostly real -
 * registration validates an owned delivered machine, cleanout posts a fixed
 * cost and clears residue per machine, rinsate disposal is idempotent per
 * machine/day with a seeded illegal-detection fine, contamination is recorded
 * per machine and field, and label/drift/resistance checks have live callers -
 * findings 2 high, 1 medium, 2 low: pollinator notice coverage trusts an
 * unvalidated apiary id (S36-R1), stored pesticide is unlinked from the
 * sprayed inventory (S36-R2), unregistered sprayers skip changeover (S36-R3),
 * and storage/notice arithmetic truncates at the year boundary (S36-R4) with
 * a non-climate label weather read (S36-R5); economics not established.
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
    // Engine authority (stage 6): buffer is blocking while wind and
    // off-target drift are priced in standard runs, and the checker must use
    // the same climate/year-aware weather as the drift engine (S36-R5, Low).
    await expect(sheet.getByText(/buffer.*block/i).first()).toBeVisible();
    await expect(sheet.getByText(/wind.*priced/i).first()).toBeVisible();
    await expect(sheet.getByText(/same weather as the drift engine/i)).toBeVisible();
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
    // Engine authority (stage 3): cleaning costs a fixed 4,000c and the
    // override's contamination debit is capped at 0.2 (seeded 45% roll).
    await expect(override.getByText(/4,000/)).toBeVisible();
    await expect(override.getByText(/up to 20%|0\.2/i)).toBeVisible();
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
    // S36-R1 (High): notify validates only the field, and the coverage
    // predicate matches field + date, ignoring apiaryId - a notice for a
    // nonexistent apiary counts as bloom-spray coverage. The panel must name
    // the apiary and show the 30-day validity and the 0.9 efficacy cut.
    await expect(office.getByText(/apiary.*validated/i).first()).toBeVisible();
    await expect(office.getByText(/30 days/i).first()).toBeVisible();
    await expect(office.getByText(/0\.9|10% cut/i).first()).toBeVisible();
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
    // Engine authority (stage 4): legal disposal is the default at 1,500c,
    // the illegal fine is 25,000c with a 25% detection chance, one disposal
    // per machine and day, and a shortfall leaves the record pending.
    await expect(pending.getByText(/1,500/)).toBeVisible();
    await expect(pending.getByText(/25,000/)).toBeVisible();
    await expect(pending.getByText(/25%/)).toBeVisible();
    await expect(pending.getByText(/one disposal per machine and day/i)).toBeVisible();
    // S36-R4 (Low): expiry and notice arithmetic truncate at the year
    // boundary; an absolute day must carry them across.
    await expect(pending.getByText(/year boundary/i)).toBeVisible();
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
    // S36-R2 (High): the storage record is a parallel collection the spray
    // path never reads or decrements, while the sprayed inventory lots carry no
    // expiry - quantity and shelf life are caller-authored. It must be a view
    // of real inventory with a catalog expiry.
    await expect(office.getByText(/linked to sprayed inventory/i).first()).toBeVisible();
    await expect(office.getByText(/catalog shelf life/i).first()).toBeVisible();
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
    // Engine authority (stage 6): the bound is the label range; rinsate litres
    // are bounded by the stock on hand.
    await expect(office.getByText(/label range/i).first()).toBeVisible();
    await expect(office.getByText(/stock on hand/i).first()).toBeVisible();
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
    // Engine authority (stage 3): incompatible residue refuses with
    // UNCLEANED_CHANGEOVER unless the explicit override is set, the refusal
    // happens before inventory is reserved, and cleaning re-derives the field
    // roll-up from the strongest remaining machine.
    await expect(receipt.getByText(/clean before spraying/i)).toBeVisible();
    await expect(receipt.getByText(/before inventory is reserved/i)).toBeVisible();
    // S36-R3 (Medium): the gate is opt-in - an unregistered machine records no
    // residue and never refuses - so the receipt must show that registration
    // is required to be held to the changeover.
    await expect(receipt.getByText(/register the sprayer/i)).toBeVisible();
  });
});
