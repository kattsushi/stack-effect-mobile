import { Effect } from "effect"
import { Story } from "effect/ui/testing"
import { expect, test } from "vitest"
import { logic } from "./Counter"

test("each press increments the counter once", () =>
  Effect.runPromise(Effect.scoped(Effect.gen(function* () {
    const story = yield* Story.make(logic, {})
    expect(story.model).toBe(0)
    story.send({ _tag: "Increment" })
    expect(story.model).toBe(1)
    story.send({ _tag: "Increment" })
    expect(story.model).toBe(2)
  }))))
