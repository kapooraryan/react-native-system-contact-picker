import { PickContactsError } from '../PickContactsError';
import type { ContactField, PickedContact, PickOptions } from '../types';
import {
  PACKAGE_NAME,
  normalizeOptions,
  toPickedContact,
} from '../internal/shared';
import {
  getWebContactsManager,
  type WebContact,
  type WebContactProperty,
} from '../internal/web';

const FIELD_TO_PROPERTY: Readonly<Record<ContactField, WebContactProperty>> = {
  phone: 'tel',
  email: 'email',
};

function hasRequestedFields(
  contact: PickedContact,
  fields: readonly ContactField[],
  requireAll: boolean
): boolean {
  const present = fields.map((field) =>
    field === 'phone' ? contact.phones.length > 0 : contact.emails.length > 0
  );
  return requireAll ? present.every(Boolean) : present.some(Boolean);
}

export async function pickContacts(
  options?: PickOptions
): Promise<PickedContact[]> {
  const opts = normalizeOptions(options);
  const manager = getWebContactsManager();
  if (manager === undefined) {
    throw new PickContactsError(
      'unsupported',
      `${PACKAGE_NAME}: this browser does not support the Contact Picker API. Use getCapabilities().isAvailable to check before picking.`
    );
  }

  let selected: WebContact[];
  try {
    selected = await manager.select(
      ['name', ...opts.fields.map((field) => FIELD_TO_PROPERTY[field])],
      { multiple: opts.multiple }
    );
  } catch (error) {
    const isBusy = error instanceof Error && error.name === 'InvalidStateError';
    throw new PickContactsError(
      isBusy ? 'busy' : 'picker-unavailable',
      error instanceof Error ? error.message : String(error)
    );
  }

  const wantsPhone = opts.fields.includes('phone');
  const wantsEmail = opts.fields.includes('email');
  const contacts = selected
    .map((contact) =>
      toPickedContact({
        name: contact.name?.[0],
        phones: wantsPhone ? contact.tel : [],
        emails: wantsEmail ? contact.email : [],
      })
    )
    .filter((contact) =>
      hasRequestedFields(contact, opts.fields, opts.requireAllFields)
    );

  if (!opts.multiple) return contacts.slice(0, 1);
  return opts.limit > 0 ? contacts.slice(0, opts.limit) : contacts;
}
