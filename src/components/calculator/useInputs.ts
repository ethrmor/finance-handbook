import { useState } from "react"

/** Holds a calculator's inputs and knows how to put them back. */
export function useInputs<T extends object>(defaults: T) {
  const [values, setValues] = useState(defaults)

  function bind<K extends keyof T>(key: K) {
    return {
      value: values[key],
      onChange: (value: T[K]) =>
        setValues((prev) => ({ ...prev, [key]: value })),
    }
  }

  const changed = (Object.keys(defaults) as (keyof T)[]).some(
    (key) => values[key] !== defaults[key]
  )

  return { values, bind, changed, reset: () => setValues(defaults) }
}
