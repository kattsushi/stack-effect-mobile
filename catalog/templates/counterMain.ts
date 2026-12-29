import { Native, NativeApp } from "@effect/ui-native"
import { logic, render } from "{{stack:dependencyPackage=mobile-counter/logic}}/Counter"

const App = Native.component(logic).make({
  view: (h, n) => render({
    text: (label) => h.text.children(label),
    button: (label, message) => h.view.on("press", message).children(h.text.children(label)),
    group: (...children) => h.view.children(...children),
  }, n)
})

NativeApp.register(NativeApp.mount(App, {}))
