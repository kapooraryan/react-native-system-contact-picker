import type { Capabilities } from '../types';
import { UNSUPPORTED_CAPABILITIES } from '../internal/shared';
import { getWebContactsManager } from '../internal/web';

const WEB_CAPABILITIES: Capabilities = Object.freeze({
  isAvailable: true,
  provider: 'web-contact-picker',
  supportsMultipleSelection: true,
  supportsMultipleFields: true,
  supportsSelectionLimit: false,
});

export function getCapabilities(): Capabilities {
  return getWebContactsManager() === undefined
    ? UNSUPPORTED_CAPABILITIES
    : WEB_CAPABILITIES;
}
