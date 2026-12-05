package com.ak.reactnativecontactpicker;

import com.facebook.react.bridge.ReadableArray;
import com.facebook.react.bridge.ReadableMap;
import com.facebook.react.bridge.ReadableType;

final class PickRequest {
  final boolean wantsPhone;
  final boolean wantsEmail;
  final boolean multiple;
  final int limit; // 0 = No Limit
  final boolean requireAllFields;
  /** true = Android 17 ACTION_PICK_CONTACTS, false = ACTION_PICK fallback. */
  final boolean modern;

  private PickRequest(boolean phone, boolean email, boolean multiple, int limit,
                      boolean requireAll, boolean modern) {
    this.wantsPhone = phone;
    this.wantsEmail = email;
    this.multiple = multiple;
    this.limit = limit;
    this.requireAllFields = requireAll;
    this.modern = modern;
  }

  PickRequest asLegacy() {
    return new PickRequest(wantsPhone, wantsEmail, multiple, limit, requireAllFields, false);
  }

  static PickRequest from(ReadableMap options) {
    boolean phone = false, email = false;
    if (has(options, "fields", ReadableType.Array)) {
      ReadableArray fields = options.getArray("fields");
      for (int i = 0; fields != null && i < fields.size(); i++) {
        if (fields.getType(i) != ReadableType.String) continue;
        String f = fields.getString(i);
        if ("phone".equals(f)) phone = true;
        else if ("email".equals(f)) email = true;
      }
    }
    if (!phone && !email) phone = true;

    boolean multiple = has(options, "multiple", ReadableType.Boolean) && options.getBoolean("multiple");
    int limit = has(options, "limit", ReadableType.Number) ? (int) options.getDouble("limit") : 0;
    boolean requireAll = has(options, "requireAllFields", ReadableType.Boolean)
        && options.getBoolean("requireAllFields");

    return new PickRequest(phone, email, multiple, Math.max(limit, 0), requireAll,
        ModernContactPicker.isAvailable());
  }

  private static boolean has(ReadableMap map, String key, ReadableType type) {
    return map.hasKey(key) && map.getType(key) == type;
  }
}
