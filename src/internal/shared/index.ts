import type { NativePickedContact } from '../../NativeReactNativeContactPicker';
import {
  CONTACT_FIELDS,
  type Capabilities,
  type ContactField,
  type PickedContact,
  type PickOptions,
} from '../../types';

export const PACKAGE_NAME = '@kapooraryan/react-native-contact-picker';

export const UNSUPPORTED_CAPABILITIES: Capabilities = Object.freeze({
  isAvailable: false,
  provider: 'none',
  supportsMultipleSelection: false,
  supportsMultipleFields: false,
  supportsSelectionLimit: false,
});

export interface NativePickOptions {
  fields: ContactField[];
  multiple: boolean;
  limit: number; // 0 -> No Limit
  requireAllFields: boolean;
}

export function normalizeOptions({
  fields = ['phone'],
  maxContacts = 1,
  requireAllFields = false,
}: PickOptions = {}): NativePickOptions {
  if (fields.length === 0 || fields.some((f) => !CONTACT_FIELDS.includes(f))) {
    throw new TypeError(
      `\`fields\` must be a non-empty array of: ${CONTACT_FIELDS.join(', ')}`
    );
  }
  const unlimited = maxContacts === 'unlimited';
  if (!unlimited && !(Number.isInteger(maxContacts) && maxContacts >= 1)) {
    throw new TypeError(
      "`maxContacts` must be a positive integer or 'unlimited'"
    );
  }
  return {
    fields,
    multiple: unlimited || maxContacts > 1,
    limit: unlimited ? 0 : maxContacts,
    requireAllFields: requireAllFields === true,
  };
}

export function toPickedContact(
  contact: Partial<NativePickedContact>
): PickedContact {
  return {
    id: contact.id || undefined,
    name: contact.name ?? '',
    phones: contact.phones ?? [],
    emails: contact.emails ?? [],
  };
}
