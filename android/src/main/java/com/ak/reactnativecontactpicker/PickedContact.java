package com.ak.reactnativecontactpicker;

import com.facebook.react.bridge.Arguments;
import com.facebook.react.bridge.WritableArray;
import com.facebook.react.bridge.WritableMap;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

final class PickedContact {
  final String id;
  String name;
  final Set<String> phones = new LinkedHashSet<>();
  final Set<String> emails = new LinkedHashSet<>();

  PickedContact(String id, String name) {
    this.id = id;
    this.name = name == null ? "" : name;
  }

  WritableMap toWritableMap() {
    WritableMap map = Arguments.createMap();
    map.putString("id", id);
    map.putString("name", name);
    WritableArray p = Arguments.createArray();
    for (String s : phones) p.pushString(s);
    WritableArray e = Arguments.createArray();
    for (String s : emails) e.pushString(s);
    map.putArray("phones", p);
    map.putArray("emails", e);
    return map;
  }

  static WritableArray toWritableArray(List<PickedContact> contacts) {
    WritableArray array = Arguments.createArray();
    for (PickedContact c : contacts) array.pushMap(c.toWritableMap());
    return array;
  }

  static List<PickedContact> empty() {
    return new ArrayList<>();
  }
}
