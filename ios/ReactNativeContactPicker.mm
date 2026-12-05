#import "ReactNativeContactPicker.h"

#import <Contacts/Contacts.h>
#import <ContactsUI/ContactsUI.h>
#import <React/RCTUtils.h>

#ifdef RCT_NEW_ARCH_ENABLED
#import <ReactNativeContactPickerSpec/ReactNativeContactPickerSpec.h>

@interface ReactNativeContactPicker () <NativeReactNativeContactPickerSpec>
@end
#endif

// The picker runs out of process, so no Contacts permission or NSContactsUsageDescription is needed.
@interface ReactNativeContactPicker () <CNContactPickerDelegate>
@end

@implementation ReactNativeContactPicker {
  RCTPromiseResolveBlock _resolve;
  RCTPromiseRejectBlock _reject;
  __weak CNContactPickerViewController *_picker;
  BOOL _multiple;
  BOOL _wantsPhone;
  BOOL _wantsEmail;
}

RCT_EXPORT_MODULE(ReactNativeContactPicker)

+ (BOOL)requiresMainQueueSetup
{
  return NO;
}

// All the work is UIKit work, so every method runs on the main queue.
- (dispatch_queue_t)methodQueue
{
  return dispatch_get_main_queue();
}

RCT_EXPORT_METHOD(pickContacts:(NSDictionary *)options
                  resolve:(RCTPromiseResolveBlock)resolve
                  reject:(RCTPromiseRejectBlock)reject)
{
  if (_resolve != nil) {
    if (_picker != nil) {
      reject(@"E_BUSY", @"A contact picker is already open.", nil);
      return;
    }
    [self settle:@[]];
  }

  UIViewController *presenter = RCTPresentedViewController();
  if (presenter == nil) {
    reject(@"E_NO_ACTIVITY", @"No view controller to present the contact picker from.", nil);
    return;
  }
  if (presenter.isBeingDismissed || presenter.isBeingPresented) {
    reject(@"E_NO_ACTIVITY", @"Cannot present the contact picker while another screen is animating.", nil);
    return;
  }

  NSArray *fields = [options[@"fields"] isKindOfClass:[NSArray class]] ? options[@"fields"] : @[];
  _wantsPhone = [fields containsObject:@"phone"];
  _wantsEmail = [fields containsObject:@"email"];
  if (!_wantsPhone && !_wantsEmail) _wantsPhone = YES;
  _multiple = [RCTNilIfNull(options[@"multiple"]) boolValue];
  BOOL requireAll = [RCTNilIfNull(options[@"requireAllFields"]) boolValue];

  CNContactPickerViewController *picker = [CNContactPickerViewController new];

  NSMutableArray<NSString *> *keys = [NSMutableArray array];
  NSMutableArray<NSString *> *clauses = [NSMutableArray array];
  if (_wantsPhone) {
    [keys addObject:CNContactPhoneNumbersKey];
    [clauses addObject:@"phoneNumbers.@count > 0"];
  }
  if (_wantsEmail) {
    [keys addObject:CNContactEmailAddressesKey];
    [clauses addObject:@"emailAddresses.@count > 0"];
  }
  picker.displayedPropertyKeys = keys;
  picker.predicateForEnablingContact =
      [NSPredicate predicateWithFormat:[clauses componentsJoinedByString:(requireAll ? @" AND " : @" OR ")]];

  _resolve = resolve;
  _reject = reject;
  _picker = picker;

  picker.delegate = self;
  [presenter presentViewController:picker animated:YES completion:nil];
}

RCT_EXPORT_SYNCHRONOUS_TYPED_METHOD(NSDictionary *, getCapabilities)
{
  return @{
    @"provider" : @"ios-contacts-ui",
    @"supportsMultipleSelection" : @YES,
    @"supportsMultipleFields" : @YES,
    @"supportsSelectionLimit" : @NO,
  };
}

- (BOOL)respondsToSelector:(SEL)aSelector
{
  if (aSelector == @selector(contactPicker:didSelectContacts:)) {
    return _multiple;
  }
  if (aSelector == @selector(contactPicker:didSelectContact:)) {
    return !_multiple;
  }
  return [super respondsToSelector:aSelector];
}

- (void)contactPickerDidCancel:(CNContactPickerViewController *)picker
{
  [self settle:@[]];
}

- (void)contactPicker:(CNContactPickerViewController *)picker didSelectContact:(CNContact *)contact
{
  [self settle:@[ [self serialize:contact] ]];
}

- (void)contactPicker:(CNContactPickerViewController *)picker didSelectContacts:(NSArray<CNContact *> *)contacts
{
  NSMutableArray *out = [NSMutableArray arrayWithCapacity:contacts.count];
  for (CNContact *c in contacts) {
    [out addObject:[self serialize:c]];
  }
  [self settle:out];
}

- (void)invalidate
{
  RCTPromiseRejectBlock reject = _reject;
  _resolve = nil;
  _reject = nil;
  CNContactPickerViewController *picker = _picker;
  _picker = nil;
  if (reject) {
    reject(@"E_NO_ACTIVITY", @"React Native was reloaded while the contact picker was open.", nil);
  }
  if (picker) {
    dispatch_async(dispatch_get_main_queue(), ^{
      [picker dismissViewControllerAnimated:NO completion:nil];
    });
  }
}

- (void)settle:(NSArray *)result
{
  RCTPromiseResolveBlock resolve = _resolve;
  _resolve = nil;
  _reject = nil;
  _picker = nil;
  if (resolve) resolve(result);
}

- (NSDictionary *)serialize:(CNContact *)contact
{
  NSString *name = nil;
  NSArray *nameKeys = @[ [CNContactFormatter descriptorForRequiredKeysForStyle:CNContactFormatterStyleFullName] ];
  if ([contact areKeysAvailable:nameKeys]) {
    name = [CNContactFormatter stringFromContact:contact style:CNContactFormatterStyleFullName];
  }
  if (name.length == 0 && [contact isKeyAvailable:CNContactOrganizationNameKey]) {
    name = contact.organizationName;
  }

  NSMutableOrderedSet<NSString *> *phones = [NSMutableOrderedSet orderedSet];
  if (_wantsPhone && [contact isKeyAvailable:CNContactPhoneNumbersKey]) {
    for (CNLabeledValue<CNPhoneNumber *> *lv in contact.phoneNumbers) {
      if (lv.value.stringValue.length > 0) [phones addObject:lv.value.stringValue];
    }
  }

  NSMutableOrderedSet<NSString *> *emails = [NSMutableOrderedSet orderedSet];
  if (_wantsEmail && [contact isKeyAvailable:CNContactEmailAddressesKey]) {
    for (CNLabeledValue<NSString *> *lv in contact.emailAddresses) {
      if (lv.value.length > 0) [emails addObject:lv.value];
    }
  }

  return @{
    @"id" : contact.identifier ?: @"",
    @"name" : name ?: @"",
    @"phones" : phones.array,
    @"emails" : emails.array,
  };
}

#ifdef RCT_NEW_ARCH_ENABLED
- (std::shared_ptr<facebook::react::TurboModule>)getTurboModule:
    (const facebook::react::ObjCTurboModule::InitParams &)params
{
  return std::make_shared<facebook::react::NativeReactNativeContactPickerSpecJSI>(params);
}
#endif

@end
