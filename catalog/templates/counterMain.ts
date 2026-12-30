import { Native, NativeApp } from "@effect/ui-native"
import { logic, render } from "{{stack:dependencyPackage=mobile-counter/logic}}/Counter"

const App = Native.component(logic).make({
  view: (h, n) => render({
    text: (label) => h.text.style({ fontSize: 40, color: "#15342f" }).children(label),
    button: (label, message) => h.view.style({
      minHeight: 48, justifyContent: "center", paddingHorizontal: 28, paddingVertical: 16,
      backgroundColor: "#155e52", borderRadius: 12
    }).on("press", message).children(h.text.style({ fontSize: 16, color: "#ffffff" }).children(label)),
    group: (...children) => h.view.style({
      flex: 1, alignItems: "center", justifyContent: "center", padding: 32, gap: 24
    }).children(...children),
  }, n)
})

NativeApp.register(NativeApp.mount(App, {}))
