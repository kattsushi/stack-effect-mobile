import { Native, NativeApp } from "@effect/ui-native"
import { Schema } from "effect"
import { Component } from "effect/ui"

const logic = Component.define({
  name: "Welcome",
  model: Schema.Null,
  message: Schema.Never
}).logic({
  init: () => null,
  update: () => null
})

const App = Native.component(logic).make({
  view: (h) => h.view.style({ flex: 1, justifyContent: "center", alignItems: "center" })
    .children(h.text.children("Welcome!"))
})

NativeApp.register(NativeApp.mount(App, {}))
