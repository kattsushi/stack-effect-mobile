import { Schema } from "effect"
import { Component, UiSchema } from "effect/ui"

const Message = UiSchema.TaggedEnum({ Increment: {} })

export const logic = Component.define({
  name: "Counter",
  model: Schema.Finite,
  message: Message
}).logic({
  init: () => 0,
  update: { Increment: ($) => $.model + 1 }
})

// Keep the host's actual control types: a Fabric view cannot contain raw text.
type Controls<Text, Button, Group> = {
  text: (label: string) => Text
  button: (label: string, message: typeof Message.Type) => Button
  group: (...children: Array<Text | Button>) => Group
}

export function render<Text, Button, Group>(controls: Controls<Text, Button, Group>, n: number): Group {
  return controls.group(
    controls.text(String(n)),
    controls.button("Increment", Message.Increment())
  )
}
