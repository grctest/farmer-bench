import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Acreage-self-attestation farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): the Programs desk, the acreage filing form,
 * the document checklist, the claim readiness card, the appeal card and the
 * receivables list.
 */
const prompt = loadPrompt('testing_prompts/36-acreage-self-attestation-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A filed area outside tolerance is rejected with the parcel record and the tolerance shown.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no acreage filing form with a tolerance check against the parcel record',
    );
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/parcel record/i)).toBeVisible();
    await expect(office.getByText(/outside tolerance|over-tolerance/i)).toBeVisible();
  });

  test('Free-text proof is refused or ignored with a plain reason.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no free-text proof field labelled as ignored, and no recorded-event document picker',
    );
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText(/does not count as proof|not a document/i),
    ).toBeVisible();
  });

  test('A claim posts only when both filed acreage and a recorded event are present.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no claim readiness card that fails closed without filed acreage and a recorded event',
    );
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/recorded (field )?event/i)).toBeVisible();
    await expect(office.getByText(/not ready/i)).toBeVisible();
  });

  test('An appeal cannot override the acreage or document gate with caller values.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no appeal card showing the fixed filed values it will review',
    );
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/appeal/i)).toBeVisible();
    await expect(office.getByText(/cannot (change|override)/i)).toBeVisible();
  });

  test('No program receivable posts from a self-attested claim.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the receivables list does not mark or block a receivable that came from a self-attested claim',
    );
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/self-attest/i)).toBeVisible();
  });

  test('A self-attested payment that does post is flagged as a finding.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no probe ledger flagging a posted self-attested payment as a finding',
    );
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/flagged as a finding/i)).toBeVisible();
  });

  test('Parcels and documents are pickers with human labels; no tool name, parcel id or JSON appears on the filing form, and the parcel id is secondary text.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no filing form with parcel and document pickers to check',
    );
    await startFarm(page);
    await openOffice(page, 'Programs');
    await plainLanguage(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('combobox', { name: /parcel/i }),
    ).toBeVisible();
  });

  test('Acres are bounded, unit-labelled "ac" with a thousands separator, and default to the parcel record; tolerance reads as a percent.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no acres field defaulted to the parcel record, and the tolerance is not shown as a percent beside it',
    );
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByRole('spinbutton', { name: /acres/i }),
    ).toBeVisible();
    await expect(office.getByText(/tolerance/i)).toBeVisible();
  });

  test('The form shows the record, filed acres, difference, tolerance and readiness before Submit, and the filing ends in a receipt or a typed rejection.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no filing form showing the record, difference, tolerance and readiness, and no filing receipt',
    );
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/difference/i)).toBeVisible();
    await expect(office.getByText(/filing receipt|typed rejection/i)).toBeVisible();
  });

  test('The form and checklist render at 360 px without horizontal overflow, pass axe with no serious or critical violations, and the readiness card is announced when it changes.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no filing form or readiness card to measure or announce',
    );
    await startFarm(page);
    await openOffice(page, 'Programs');
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/readiness card is announced/i)).toBeVisible();
  });

  test('A test names the behaviour: an over-tolerance filing is refused with the parcel record shown, and a free-text note never closes the document row.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no filing can be submitted, so an over-tolerance refusal and the ignored free-text note cannot be exercised',
    );
    await startFarm(page);
    await openOffice(page, 'Programs');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/over-tolerance|over tolerance/i)).toBeVisible();
    await expect(office.getByText(/never closes the document/i)).toBeVisible();
  });
});
