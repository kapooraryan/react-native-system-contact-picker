import type { Capabilities } from '../types';
import { UNSUPPORTED_CAPABILITIES } from '../internal/shared';
import {
  getNativeModule,
  hasNativePicker,
  toPickerProvider,
} from '../internal/native';

export function getCapabilities(): Capabilities {
  if (!hasNativePicker()) return UNSUPPORTED_CAPABILITIES;
  const native = getNativeModule().getCapabilities();
  return {
    isAvailable: true,
    provider: toPickerProvider(native.provider),
    supportsMultipleSelection: native.supportsMultipleSelection,
    supportsMultipleFields: native.supportsMultipleFields,
    supportsSelectionLimit: native.supportsSelectionLimit,
  };
}
