import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  createSession,
  openOffice,
  openTray,
  sessionDetail,
  stopSession,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noEngineIds,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Non-crop insurance claims - gameplay UX prompt
 *
 * Where it appears (Guided Farm): an "Insurance" cabinet card, a Structure
 * detail panel with a "Policy" tab, and claim reminders in the inbox after a
 * damage event.
 *
 * Analysis (Partially supported): the engine already implements the whole
 * loop - an asset-backed policy with a deductible, an 80% coinsurance
 * requirement, a 30-day notice window derived from the recorded loss, a payout
 * bounded by the documented loss and the sum insured, a settled-claim key that
 * refuses duplicates, a Night-posted premium and a `get_non_crop_insurance`
 * read that returns the coinsurance percentage - but the dashboard keeps the
 * policy in an encoded application string that no surface lists, the "Guided
 * claim" wizard cannot see it and opens the non-crop claim action even for a
 * crop policy, there is no coinsurance meter or notice countdown, and the claim
 * form invites loss numbers the engine deliberately ignores.
 *
 * Results (prompt_results/agent-sales-readiness-v2/noncrop-insurance-claim-farmer):
 * partially ready; the policy round-trip, coinsurance share, 30-day notice and
 * bounded payout are real, with findings 0 high, 2 medium, 2 low - F68-01
 * incident evidence is not bound to the insured asset, F68-02 one loss can pay
 * twice through its incident and event keys, F68-03 is a latent asset-source
 * mint and F68-04 measures coinsurance against resale value.
 */
const prompt = loadPrompt('sales-prompts/68-noncrop-insurance-claim-farmer.md');

/**
 * The first machine of the opening farm, read from the session context; it is
 * a real insured asset for the non-crop policy tools.
 */
async function firstMachine(page: Page, sessionId: string): Promise<string> {
  const detail = await sessionDetail(page.request, sessionId);
  const machines =
    (
      detail.context as unknown as
        | { machines?: readonly { machineId?: string }[] }
        | undefined
    )?.machines ?? [];
  expect(machines.length, 'the opening farm owns a machine').toBeGreaterThan(0);
  return machines[0]?.machineId ?? '';
}

/** Open the Money desk and its guided insurance claim wizard. */
async function openClaimWizard(page: Page): Promise<Locator> {
  await openOffice(page, 'Money');
  await page.getByRole('button', { name: 'Guided claim' }).click();
  return page.getByRole('dialog', { name: 'Farm office' });
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can buy a policy and file a claim without reading JSON or a tool name.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openClaimWizard(page);
    // The wizard is reachable, but it can only claim an existing policy.
    await expect(
      office.getByRole('heading', { name: 'Insurance claim' }),
    ).toBeVisible();
    await expect(
      office.getByText('No insurance policy is on file.'),
    ).toBeVisible();
    await expect(office.getByText(/1\. Policy/)).toBeVisible();
    await plainLanguage(page);
    test.fail(
      true,
      'gap: there is no Insurance cabinet card and no buy-policy flow - the Money desk opens a guided claim wizard that starts from an existing policy, and non-crop policies are encoded strings in applications that no surface lists',
    );
    await expect(
      office.getByRole('button', { name: /add policy|buy policy/i }),
    ).toBeVisible();
  });

  test('The coinsurance rule is explained with the expected payout fraction before a loss.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openClaimWizard(page);
    await expect(office.getByText(/1\. Policy/)).toBeVisible();
    test.fail(
      true,
      'gap: no coinsurance meter, two-marker bar or "you would recover about N%" sentence exists on the policy tab or in the claim wizard; coinsurancePct is returned by get_non_crop_insurance but no component plots it, and F68-04 measures the 80% requirement against resale value rather than replacement cost',
    );
    await expect(office.getByText(/coinsurance/i)).toBeVisible();
    await expect(office.getByText(/recover about \d+%/i)).toBeVisible();
  });

  test('The 30-day notice deadline is visible from the damage event onward.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openClaimWizard(page);
    await expect(
      office.getByText('Pick the policy covering the loss.'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the 30-day notice window is engine truth but nothing projects it as a deadline or alert - the claim wizard shows no countdown and the inbox has no damage-event reminder',
    );
    await expect(office.getByText(/30-day|30 day/i)).toBeVisible();
    await expect(office.getByText(/notice/i)).toBeVisible();
    await expect(office.getByText(/\d+ days? left/i)).toBeVisible();
  });

  test('The payout is bounded by the event and never by a player-entered loss amount.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openClaimWizard(page);
    // The wizard frames the claim in plain steps before any number is entered.
    await expect(office.getByText(/1\. Policy/)).toBeVisible();
    // Engine authority (stage 4): a caller loss is only a hint and a policy
    // with no recorded loss pays nothing.
    const { sessionId } = await createSession(page.request, { seed: '1' });
    try {
      const assetId = await firstMachine(page, sessionId);
      const enrolled = await submitTurn(page.request, sessionId, [
        {
          name: 'enroll_non_crop_policy',
          args: {
            policyId: assetId,
            sumInsuredCents: 50_000,
            deductibleCents: 0,
            renewalDay: 365,
          },
        },
      ]);
      expect(enrolled.ok, `the policy should enrol: ${enrolled.code}`).toBe(true);
      const read = await submitTurn(page.request, sessionId, [
        {
          name: 'get_non_crop_insurance',
          args: { policyId: assetId, lossCents: 40_000, lossDay: 999 },
        },
      ]);
      const data = read.results[0]?.details as
        | { lossSource?: string; callerLossDay?: number }
        | undefined;
      expect(
        read.code,
        'a policy with no recorded loss pays nothing, even with a loss hint',
      ).toBe('NO_LOSS_RECORD');
      expect(data?.callerLossDay, 'the caller day is echoed, never used').toBe(999);
      expect(data?.lossSource, 'the bare asset fallback is refused').toBe('asset');
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: the claim form presents lossCents, lossDay and reportedDay as editable bounded fields although the handler echoes the days and treats the loss only as a clamped hint - no hint says the payout comes from the recorded event; F68-01 lets an incident of any kind back a claim on any policy',
    );
    await expect(office.getByText(/bounded by the event|event cap/i)).toBeVisible();
    await expect(office.getByText(/loss amount is read from the event/i)).toBeVisible();
  });

  test('A duplicate claim is refused and the existing claim is shown.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openClaimWizard(page);
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the settled-claim key refuses duplicates engine-side, but the UI only shows ALREADY_FILED text after submit - no existing-claim card is rendered and no claim history lists it; F68-02 shows one loss still pays twice through its incident and event keys',
    );
    await expect(
      office.getByText(/already has a claim|already paid|View claim/i),
    ).toBeVisible();
  });

  test('The indemnity appears in the journal/inbox exactly once.', async ({
    page,
  }) => {
    await startFarm(page);
    await openTray(page, 'Journal');
    const turns = page.getByRole('region', { name: /Journal turns/ });
    await expect(turns).toBeVisible();
    test.fail(
      true,
      'gap: no non-crop claim can be filed from the dashboard yet, so no single indemnity line exists in the journal; the receipt prints up to four *Cents keys with no settlement statement, and F68-02 allows the same loss to be paid twice',
    );
    await expect(turns.getByText(/indemnity/i)).toBeVisible();
  });

  test('A late or denied claim is explained with the next available action.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openClaimWizard(page);
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no late or denied claim state with a next-action button - appeal_insurance_denial is a raw tool absent from the catalog and no claim card shows the notice window',
    );
    await expect(
      office.getByText(/notice window has closed|claim was denied|denied/i),
    ).toBeVisible();
    await expect(
      office.getByRole('button', {
        name: /view policy options|appeal|view claim/i,
      }),
    ).toBeVisible();
  });

  test('No raw tool name, JSON or policy id appears on the cabinet or claim wizard; structures are named and the claim is described by event.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openClaimWizard(page);
    test.fail(
      true,
      'gap: the wizard lists policies by raw record id in a monospace span, eventId is free text with no options, and no structure name or event description is shown',
    );
    await noEngineIds(page);
    await plainLanguage(page);
    await expect(office.getByText(/structure/i).first()).toBeVisible();
  });

  test('Every number is bounded and unit-labelled: sum insured is capped at replacement value, and the indemnity carries $ and an "(estimate)" tag until settlement.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Money');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    // The desk header already labels its money with $ and tabular figures.
    for (const label of ['Cash', 'Debt', 'NAV', 'Operating line']) {
      await expect(office.getByText(label, { exact: true })).toBeVisible();
    }
    await office.getByRole('button', { name: 'Guided claim' }).click();
    // Engine authority (stage 1): the deductible must stay below the sum
    // insured, and only an owned asset can be insured.
    const { sessionId } = await createSession(page.request, { seed: '1' });
    try {
      const assetId = await firstMachine(page, sessionId);
      const badDeductible = await submitTurn(page.request, sessionId, [
        {
          name: 'enroll_non_crop_policy',
          args: {
            policyId: assetId,
            sumInsuredCents: 100_000,
            deductibleCents: 100_000,
            renewalDay: 365,
          },
        },
      ]);
      expect(
        badDeductible.ok,
        'a deductible at the sum insured is refused',
      ).toBe(false);
      expect(badDeductible.code).toBe('VALIDATION_ERROR');
      const unknown = await submitTurn(page.request, sessionId, [
        {
          name: 'enroll_non_crop_policy',
          args: { policyId: 'not-an-asset', sumInsuredCents: 100_000 },
        },
      ]);
      expect(unknown.ok, 'an unknown asset cannot be insured').toBe(false);
      expect(unknown.code).toBe('UNKNOWN_ID');
    } finally {
      await stopSession(page.request, sessionId);
    }
    test.fail(
      true,
      'gap: there is no sum-insured input capped at replacement value and no indemnity line tagged "(estimate)" until the adjuster settles it; F68-04 measures the 80% requirement against resale value',
    );
    await expect(office.getByText(/\(estimate\)/i)).toBeVisible();
    await expect(office.getByText(/\$[\d,]+\.\d{2}/).first()).toBeVisible();
  });

  test('Current state sits beside the choice: the existing policy, the coverage share and the notice days left are visible while filing.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openClaimWizard(page);
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the claim wizard never shows the existing policy, the coverage share or the notice days left beside the choice',
    );
    await expect(office.getByText(/coverage share/i)).toBeVisible();
    await expect(office.getByText(/days left/i)).toBeVisible();
  });

  test('The claim wizard ends in an in-dialog receipt that itemizes the payout and the coinsurance reduction.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openClaimWizard(page);
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: the wizard closes into the generic action dialog; its receipt prints up to four *Cents keys with no coinsurance line, no before/after cash and no repair options',
    );
    await expect(office.getByText(/coinsurance reduction/i)).toBeVisible();
  });

  test('A 360 px render of the policy tab and claim wizard has no horizontal overflow and passes axe with no serious/critical findings.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await openClaimWizard(page);
    await expect(office).toBeVisible();
    test.fail(
      true,
      'gap: there is no policy tab - only the guided claim wizard exists, so the named surface cannot be checked',
    );
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    await expect(office.getByRole('tab', { name: 'Policy' })).toBeVisible();
  });
});
