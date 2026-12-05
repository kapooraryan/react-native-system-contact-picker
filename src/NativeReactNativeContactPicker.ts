import { TurboModuleRegistry, type TurboModule } from 'react-native';

export type NativePickedContact = {
  id: string;
  name: string;
  phones: Array<string>;
  emails: Array<string>;
};

export type NativeCapabilities = {
  provider: string;
  supportsMultipleSelection: boolean;
  supportsMultipleFields: boolean;
  supportsSelectionLimit: boolean;
};

export interface Spec extends TurboModule {
  // Object, not a typed struct: keeps iOS shared across architectures.
  pickContacts(options: Object): Promise<Array<NativePickedContact>>;
  getCapabilities(): NativeCapabilities;
}

export default TurboModuleRegistry.get<Spec>('ReactNativeContactPicker');
